'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/utils/api';

type PremiumPlan = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  currency: string;
  billing_period: 'monthly' | 'yearly';
  is_active: boolean;
  features: string[];
  created_at?: string;
  updated_at?: string;
};

type PlanForm = {
  name: string;
  slug: string;
  description: string;
  price: string;
  currency: string;
  billing_period: 'monthly' | 'yearly';
  is_active: boolean;
  features: string;
};

const emptyForm: PlanForm = {
  name: '',
  slug: '',
  description: '',
  price: '',
  currency: 'NGN',
  billing_period: 'monthly',
  is_active: true,
  features: '',
};

const PLANS_URL = 'api/admin/premium/plans/';

export default function AdminPremiumPlansPage() {
  const [plans, setPlans] = useState<PremiumPlan[]>([]);
  const [form, setForm] = useState<PlanForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError('');
    
    try {
      const data = await apiRequest(PLANS_URL);
    
      // Supports either a paginated DRF response or a plain array.
      const planList = Array.isArray(data) ? data : data?.results;
    
      setPlans(Array.isArray(planList) ? planList : []);
    } catch (err) {
      console.error('Failed to load Premium plans:', err);
      setError('Unable to load Premium plans. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);
  
  const updateField = <K extends keyof PlanForm>(
    field: K,
    value: PlanForm[K],
  ) => {
    setForm((current) => ({
    ...current,
    [field]: value,
    }));
  };
  
  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
    setSuccess('');
  };
  
  const startEditing = (plan: PremiumPlan) => {
    setEditingId(plan.id);
    
    setForm({
      name: plan.name ?? '',
      slug: plan.slug ?? '',
      description: plan.description ?? '',
      price: String(plan.price ?? ''),
      currency: plan.currency ?? 'NGN',
      billing_period: plan.billing_period ?? 'monthly',
      is_active: Boolean(plan.is_active),
      features: Array.isArray(plan.features)
        ? plan.features.join('\n')
        : '',
    });
    
    setError('');
    setSuccess('');
    
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  
  };
  
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
    setSaving(true);
    setError('');
    setSuccess('');
    
    const price = Number(form.price);
    
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a valid price of zero or more.');
      setSaving(false);
      return;
    }
    
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      price: price.toFixed(2),
      currency: form.currency,
      billing_period: form.billing_period,
      is_active: form.is_active,
      features: form.features
        .split('\n')
        .map((feature) => feature.trim())
        .filter(Boolean),
    };
    
    try {
      if (editingId !== null) {
        await apiRequest(`${PLANS_URL}${editingId}/`, {
          method: 'PATCH',
          data: payload,
        });
    
        setSuccess('Premium plan updated successfully.');
      } else {
        await apiRequest(PLANS_URL, {
          method: 'POST',
          data: payload,
        });
    
        setSuccess('Premium plan created successfully.');
      }
    
      setForm(emptyForm);
      setEditingId(null);
      await fetchPlans();
    } catch (err) {
      console.error('Failed to save Premium plan:', err);
      setError(
        'Unable to save the plan. Check that the name, slug, price, and other fields are valid.',
      );
    } finally {
      setSaving(false);
    }
  
  };
  
  const handleDelete = async (plan: PremiumPlan) => {
    const confirmed = window.confirm(
    `Are you sure you want to delete "${plan.name}"? This action cannot be undone.`,
    );
    
    if (!confirmed) return;
    
    setDeletingId(plan.id);
    setError('');
    setSuccess('');
    
    try {
      await apiRequest(`${PLANS_URL}${plan.id}/`, {
        method: 'DELETE',
      });
    
      setSuccess(`"${plan.name}" was deleted.`);
      setPlans((current) => current.filter((item) => item.id !== plan.id));
    
      if (editingId === plan.id) {
        resetForm();
      }
    } catch (err) {
      console.error('Failed to delete Premium plan:', err);
      setError(
        'Unable to delete this plan. It may already have subscriptions associated with it.',
      );
    } finally {
      setDeletingId(null);
    }
  
  };

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-zinc-950 dark:text-white sm:p-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6">
          <h1 className="text-2xl font-bold sm:text-3xl">
            Premium Plan Management
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Create and manage the subscription plans available to Tribe users.
          </p>
        </header>
    
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}
    
        {success && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
          >
            {success}
          </div>
        )}
    
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">
              {editingId !== null ? 'Edit Premium Plan' : 'Create Premium Plan'}
            </h2>
    
            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Cancel edit
              </button>
            )}
          </div>
    
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Plan name</span>
                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="e.g. Tribe Premium Monthly"
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
    
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Slug</span>
                <input
                  required
                  value={form.slug}
                  onChange={(event) => updateField('slug', event.target.value)}
                  placeholder="e.g. tribe-premium-monthly"
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
    
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Price</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => updateField('price', event.target.value)}
                  placeholder="1500.00"
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </label>
    
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Currency</span>
                <select
                  value={form.currency}
                  onChange={(event) => updateField('currency', event.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                >
                  <option value="NGN">NGN — Nigerian Naira</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="EUR">EUR — Euro</option>
                </select>
              </label>
    
              <label className="block">
                <span className="mb-1 block text-sm font-medium">
                  Billing period
                </span>
                <select
                  value={form.billing_period}
                  onChange={(event) =>
                    updateField(
                      'billing_period',
                      event.target.value as PlanForm['billing_period'],
                    )
                  }
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </label>
    
              <label className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-zinc-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    updateField('is_active', event.target.checked)
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              
                <div>
                  <span className="block text-sm font-medium">
                    Active plan
                  </span>
              
                  <span className="block text-xs text-gray-500 dark:text-gray-400">
                    Active plans are available for users to subscribe to.
                  </span>
                </div>
              </label>
            </div>
    
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Description</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                placeholder="Describe what this plan offers."
                className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
    
            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                Features (one feature per line)
              </span>
              <textarea
                rows={5}
                value={form.features}
                onChange={(event) => updateField('features', event.target.value)}
                placeholder={'Ad-free experience\nPremium profile features\nAdditional benefits'}
                className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
    
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving
                ? 'Saving...'
                : editingId !== null
                  ? 'Save changes'
                  : 'Create plan'}
            </button>
          </form>
        </section>
    
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Existing plans</h2>
    
            <button
              type="button"
              onClick={fetchPlans}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
    
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-gray-500 dark:bg-zinc-900 dark:text-gray-400">
              Loading Premium plans...
            </div>
          ) : plans.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <p className="font-medium">No Premium plans found.</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Create a plan using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {plans.map((plan) => (
                <article
                  key={plan.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold">{plan.name}</h3>
    
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            plan.is_active
                              ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                              : 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-400'
                          }`}
                        >
                          {plan.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
    
                      <p className="mt-1 break-all text-sm text-gray-500 dark:text-gray-400">
                        Slug: {plan.slug}
                      </p>
    
                      <p className="mt-3 text-lg font-bold text-indigo-600 dark:text-indigo-400">
                        {plan.currency} {Number(plan.price).toLocaleString()}
                        <span className="ml-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                          / {plan.billing_period === 'yearly' ? 'year' : 'month'}
                        </span>
                      </p>
    
                      {plan.description && (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                          {plan.description}
                        </p>
                      )}
    
                      {Array.isArray(plan.features) && plan.features.length > 0 && (
                        <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
                          {plan.features.map((feature, index) => (
                            <li key={`${plan.id}-feature-${index}`}>{feature}</li>
                          ))}
                        </ul>
                      )}
                    </div>
    
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(plan)}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                      >
                        Edit
                      </button>
    
                      <button
                        type="button"
                        onClick={() => handleDelete(plan)}
                        disabled={deletingId === plan.id}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deletingId === plan.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  
  );
}