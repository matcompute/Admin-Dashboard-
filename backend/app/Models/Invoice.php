<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'invoice_number',
        'title',
        'issue_date',
        'due_date',
        'total_amount',
        'status',
        'notes',
    ];

    protected $casts = [
        'issue_date' => 'date',
        'due_date' => 'date',
        'total_amount' => 'decimal:2',
    ];

    protected $appends = [
        'balance_due',
        'display_status',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function getBalanceDueAttribute(): float
    {
        $paidAmount = (float) ($this->paid_amount ?? $this->payments->sum('amount'));

        return round(max(0, (float) $this->total_amount - $paidAmount), 2);
    }

    public function getDisplayStatusAttribute(): string
    {
        if ($this->status !== 'paid' && $this->status !== 'draft' && $this->due_date?->isPast()) {
            return 'overdue';
        }

        return $this->status;
    }

    public function syncStatus(): void
    {
        $paidAmount = (float) $this->payments()->sum('amount');
        $nextStatus = $this->status;

        if ($paidAmount >= (float) $this->total_amount && (float) $this->total_amount > 0) {
            $nextStatus = 'paid';
        } elseif ($this->status === 'paid') {
            $nextStatus = 'sent';
        } elseif ($this->status !== 'draft' && $this->due_date?->isPast()) {
            $nextStatus = 'overdue';
        } elseif ($this->status === 'overdue' && $this->due_date?->isFuture()) {
            $nextStatus = 'sent';
        }

        if ($nextStatus !== $this->status) {
            $this->forceFill(['status' => $nextStatus])->saveQuietly();
        }
    }
}
