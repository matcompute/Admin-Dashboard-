<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@invoicepro.test'],
            [
                'name' => 'Admin User',
                'role' => 'admin',
                'password' => 'password123',
            ]
        );

        if (Customer::query()->exists()) {
            return;
        }

        $profiles = [
            ['name' => 'Emma Clark', 'company' => 'Northwind Logistics'],
            ['name' => 'Marco Rossi', 'company' => 'Valore Retail Group'],
            ['name' => 'Sara Conti', 'company' => 'Lighthouse Studio'],
            ['name' => 'David Kim', 'company' => 'Atlas Consulting'],
            ['name' => 'Elena Moretti', 'company' => 'Harbor Foods'],
            ['name' => 'Noah Bennett', 'company' => 'Mosaic Health'],
        ];

        foreach ($profiles as $index => $profile) {
            $customer = Customer::create([
                'name' => $profile['name'],
                'email' => 'customer' . ($index + 1) . '@example.com',
                'company' => $profile['company'],
                'phone' => '+39 0583 ' . fake()->numberBetween(100000, 999999),
                'address' => fake()->streetAddress() . ', ' . fake()->city(),
            ]);

            for ($i = 0; $i < 2; $i++) {
                $issueDate = now()->subDays(fake()->numberBetween(10, 90));
                $dueDate = (clone $issueDate)->addDays(fake()->numberBetween(14, 30));
                $status = fake()->randomElement(['draft', 'sent', 'sent', 'paid']);

                $invoice = Invoice::create([
                    'customer_id' => $customer->id,
                    'invoice_number' => 'INV-' . now()->format('Y') . '-' . str_pad((string) (($index * 2) + $i + 1), 4, '0', STR_PAD_LEFT),
                    'title' => fake()->randomElement([
                        'Quarterly maintenance package',
                        'UX design sprint',
                        'Support retainer',
                        'Data migration project',
                        'Infrastructure audit',
                    ]),
                    'issue_date' => $issueDate,
                    'due_date' => $dueDate,
                    'total_amount' => fake()->randomFloat(2, 420, 3200),
                    'status' => $status === 'paid' ? 'sent' : $status,
                    'notes' => fake()->sentence(),
                ]);

                if ($status === 'paid') {
                    $invoice->payments()->create([
                        'amount' => $invoice->total_amount,
                        'payment_date' => (clone $dueDate)->subDays(fake()->numberBetween(1, 5)),
                        'payment_method' => fake()->randomElement(['Bank transfer', 'Card']),
                        'reference' => 'PAY-' . strtoupper(fake()->bothify('??###')),
                    ]);
                } elseif ($status === 'sent' && fake()->boolean(35)) {
                    $partialAmount = round((float) $invoice->total_amount * fake()->randomFloat(2, 0.2, 0.7), 2);

                    $invoice->payments()->create([
                        'amount' => $partialAmount,
                        'payment_date' => now()->subDays(fake()->numberBetween(1, 14)),
                        'payment_method' => fake()->randomElement(['Bank transfer', 'Wire']),
                        'reference' => 'PAY-' . strtoupper(fake()->bothify('??###')),
                    ]);
                }

                $invoice->syncStatus();
            }
        }
    }
}
