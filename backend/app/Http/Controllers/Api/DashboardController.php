<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function summary(): JsonResponse
    {
        $invoices = Invoice::query()
            ->with('customer')
            ->withSum('payments as paid_amount', 'amount')
            ->latest('issue_date')
            ->get();

        $paidRevenue = (float) Payment::query()->sum('amount');
        $totalInvoiced = (float) $invoices->sum('total_amount');
        $openBalance = round($invoices->sum(fn (Invoice $invoice) => $invoice->balance_due), 2);
        $overdueInvoices = $invoices->filter(fn (Invoice $invoice) => $invoice->display_status === 'overdue')->count();

        $statusBreakdown = [
            ['label' => 'Draft', 'value' => $invoices->where('status', 'draft')->count()],
            ['label' => 'Sent', 'value' => $invoices->filter(fn (Invoice $invoice) => $invoice->display_status === 'sent')->count()],
            ['label' => 'Overdue', 'value' => $overdueInvoices],
            ['label' => 'Paid', 'value' => $invoices->where('status', 'paid')->count()],
        ];

        $periods = collect(range(5, 0))
            ->map(fn (int $offset) => now()->startOfMonth()->subMonths($offset));

        $paymentBuckets = Payment::query()
            ->selectRaw("strftime('%Y-%m', payment_date) as period, SUM(amount) as total")
            ->groupBy('period')
            ->pluck('total', 'period');

        $revenueSeries = $periods->map(function (Carbon $period) use ($paymentBuckets) {
            $key = $period->format('Y-m');

            return [
                'label' => $period->format('M'),
                'total' => (float) ($paymentBuckets[$key] ?? 0),
            ];
        })->values();

        $recentInvoices = $invoices
            ->take(6)
            ->values();

        return response()->json([
            'totals' => [
                'customers' => Customer::query()->count(),
                'invoices' => $invoices->count(),
                'overdue_invoices' => $overdueInvoices,
                'paid_revenue' => round($paidRevenue, 2),
                'open_balance' => $openBalance,
                'collection_rate' => $totalInvoiced > 0 ? round(($paidRevenue / $totalInvoiced) * 100, 1) : 0,
            ],
            'status_breakdown' => $statusBreakdown,
            'revenue_series' => $revenueSeries,
            'recent_invoices' => $recentInvoices,
        ]);
    }
}
