<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InvoiceDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_log_in_and_load_dashboard_summary(): void
    {
        User::query()->create([
            'name' => 'Admin User',
            'email' => 'admin@invoicepro.test',
            'role' => 'admin',
            'password' => 'password123',
        ]);

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'admin@invoicepro.test',
            'password' => 'password123',
        ]);

        $loginResponse
            ->assertOk()
            ->assertJsonStructure([
                'token',
                'user' => ['id', 'name', 'email', 'role'],
            ]);

        $token = $loginResponse->json('token');

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/dashboard/summary')
            ->assertOk()
            ->assertJsonStructure([
                'totals' => [
                    'customers',
                    'invoices',
                    'overdue_invoices',
                    'paid_revenue',
                    'open_balance',
                    'collection_rate',
                ],
                'status_breakdown',
                'revenue_series',
                'recent_invoices',
            ]);
    }

    public function test_authenticated_user_can_create_customer_invoice_and_payment(): void
    {
        $user = User::query()->create([
            'name' => 'Operations Admin',
            'email' => 'ops@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);

        Sanctum::actingAs($user);

        $customerResponse = $this->postJson('/api/customers', [
            'name' => 'Northwind Logistics',
            'email' => 'billing@northwind.test',
            'company' => 'Northwind Logistics',
            'phone' => '+39 0583 123456',
            'address' => 'Via Roma 14, Lucca',
        ]);

        $customerResponse->assertCreated();

        $invoiceResponse = $this->postJson('/api/invoices', [
            'customer_id' => $customerResponse->json('id'),
            'invoice_number' => 'INV-2026-0001',
            'title' => 'Quarterly maintenance package',
            'issue_date' => now()->subDays(7)->toDateString(),
            'due_date' => now()->addDays(14)->toDateString(),
            'total_amount' => 1200,
            'status' => 'sent',
            'notes' => 'Priority account',
        ]);

        $invoiceResponse->assertCreated();
        $this->assertSame(1200.0, (float) $invoiceResponse->json('balance_due'));

        $paymentResponse = $this->postJson('/api/invoices/' . $invoiceResponse->json('id') . '/payments', [
            'amount' => 1200,
            'payment_date' => now()->toDateString(),
            'payment_method' => 'Bank transfer',
            'reference' => 'PAY-001',
        ]);

        $paymentResponse
            ->assertCreated()
            ->assertJsonPath('invoice.status', 'paid');

        $this->assertSame(0.0, (float) $paymentResponse->json('invoice.balance_due'));
    }
}
