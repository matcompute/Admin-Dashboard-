<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->string('search'));
        $status = trim((string) $request->string('status'));

        $invoices = Invoice::query()
            ->with(['customer', 'payments'])
            ->withSum('payments as paid_amount', 'amount')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($innerQuery) use ($search) {
                    $innerQuery
                        ->where('invoice_number', 'like', "%{$search}%")
                        ->orWhere('title', 'like', "%{$search}%")
                        ->orWhereHas('customer', function ($customerQuery) use ($search) {
                            $customerQuery
                                ->where('name', 'like', "%{$search}%")
                                ->orWhere('company', 'like', "%{$search}%");
                        });
                });
            })
            ->when($status !== '', function ($query) use ($status) {
                if ($status === 'overdue') {
                    $query
                        ->whereIn('status', ['sent', 'overdue'])
                        ->whereDate('due_date', '<', now()->toDateString());

                    return;
                }

                $query->where('status', $status);
            })
            ->latest('issue_date')
            ->paginate(12);

        return response()->json($invoices);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'invoice_number' => ['required', 'string', 'max:50', 'unique:invoices,invoice_number'],
            'title' => ['required', 'string', 'max:255'],
            'issue_date' => ['required', 'date'],
            'due_date' => ['required', 'date', 'after_or_equal:issue_date'],
            'total_amount' => ['required', 'numeric', 'min:0.01'],
            'status' => ['nullable', Rule::in(['draft', 'sent'])],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $invoice = Invoice::create([
            ...$validated,
            'status' => $validated['status'] ?? 'draft',
        ]);

        $invoice->syncStatus();
        $invoice->load('customer', 'payments');
        $invoice->loadSum('payments as paid_amount', 'amount');

        return response()->json($invoice, 201);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        $invoice->load([
            'customer',
            'payments' => fn ($query) => $query->latest('payment_date'),
        ]);
        $invoice->loadSum('payments as paid_amount', 'amount');

        return response()->json($invoice);
    }

    public function update(Request $request, Invoice $invoice): JsonResponse
    {
        $validated = $request->validate([
            'customer_id' => ['sometimes', 'exists:customers,id'],
            'invoice_number' => ['sometimes', 'string', 'max:50', 'unique:invoices,invoice_number,' . $invoice->id],
            'title' => ['sometimes', 'string', 'max:255'],
            'issue_date' => ['sometimes', 'date'],
            'due_date' => ['sometimes', 'date', 'after_or_equal:issue_date'],
            'total_amount' => ['sometimes', 'numeric', 'min:0.01'],
            'status' => ['sometimes', Rule::in(['draft', 'sent'])],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $invoice->update($validated);
        $invoice->syncStatus();
        $invoice->load('customer', 'payments');
        $invoice->loadSum('payments as paid_amount', 'amount');

        return response()->json($invoice);
    }

    public function destroy(Invoice $invoice): JsonResponse
    {
        $invoice->delete();

        return response()->json([
            'message' => 'Invoice deleted.',
        ]);
    }

    public function addPayment(Request $request, Invoice $invoice): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_date' => ['required', 'date'],
            'payment_method' => ['required', 'string', 'max:100'],
            'reference' => ['nullable', 'string', 'max:255'],
        ]);

        $invoice->loadSum('payments as paid_amount', 'amount');
        $remainingBalance = $invoice->balance_due;

        if ((float) $validated['amount'] > $remainingBalance + 0.001) {
            return response()->json([
                'message' => 'Payment amount cannot exceed the remaining balance.',
            ], 422);
        }

        $invoice->payments()->create($validated);
        $invoice->syncStatus();
        $invoice->refresh();
        $invoice->load([
            'customer',
            'payments' => fn ($query) => $query->latest('payment_date'),
        ]);
        $invoice->loadSum('payments as paid_amount', 'amount');

        return response()->json([
            'message' => 'Payment recorded.',
            'invoice' => $invoice,
        ], 201);
    }
}
