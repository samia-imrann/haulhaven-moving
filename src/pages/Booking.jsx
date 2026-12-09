import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import PageHeader from '../components/PageHeader'; // Using your existing component

const SERVICE_TYPES = ['Local Move', 'Long Distance', 'Packing & Unpacking', 'Commercial / Office'];
const PROPERTY_SIZES = ['Studio', '1 Bedroom', '2 Bedrooms', '3 Bedrooms', '4+ Bedrooms'];

const EMPTY_FORM = {
    fullName: '', email: '', phone: '',
    pickupAddress: '', destinationAddress: '',
    movingDate: '', serviceType: '', propertySize: '', notes: '',
};

const todayISO = () => new Date().toISOString().split('T')[0];

const inputClass = (hasError) =>
    `w-full rounded-xl border bg-[#F5F7FA] px-4 py-3 text-sm text-[#102A43] placeholder:text-[#9AA9B8] outline-none transition focus:ring-2 ${hasError
        ? 'border-[#E05252] focus:border-[#E05252] focus:ring-[#E05252]/20'
        : 'border-[#DCE3EB] focus:border-[#F4B942] focus:bg-white focus:ring-[#F4B942]/30'
    }`;

function Field({ label, required, error, hint, children }) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-[#102A43]">
                {label} {required && <span className="text-[#E05252]">*</span>}
            </label>
            {children}
            {error ? (
                <p className="mt-1.5 text-xs font-medium text-[#E05252]">{error}</p>
            ) : hint ? (
                <p className="mt-1.5 text-xs text-[#8A99A8]">{hint}</p>
            ) : null}
        </div>
    );
}

export default function Booking() {
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [confirmation, setConfirmation] = useState(null);
    const [copied, setCopied] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const needsSize = form.serviceType === 'Local Move' || form.serviceType === 'Long Distance';

    const update = (key) => (e) => {
        const value = e.target.value;
        setForm((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => ({ ...prev, [key]: undefined, submit: undefined }));
    };

    const validate = () => {
        const next = {};
        if (form.fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
        if (form.phone.replace(/\D/g, '').length < 10) next.phone = 'Enter a valid phone number (min. 10 digits).';
        if (!form.pickupAddress.trim()) next.pickupAddress = 'Pickup address is required.';
        if (!form.destinationAddress.trim()) next.destinationAddress = 'Destination address is required.';
        if (!form.movingDate) next.movingDate = 'Choose your preferred moving date.';
        else if (form.movingDate < todayISO()) next.movingDate = 'Please pick today or a future date.';
        if (!form.serviceType) next.serviceType = 'Select a service type.';
        if (needsSize && !form.propertySize) next.propertySize = 'Select a property size.';
        return next;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const next = validate();
        setErrors(next);
        if (Object.keys(next).length > 0) {
            document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        setIsSubmitting(true);

        const { data, error } = await supabase
            .rpc('create_booking', {
                p_full_name: form.fullName,
                p_email: form.email,
                p_phone: form.phone,
                p_pickup_address: form.pickupAddress,
                p_destination_address: form.destinationAddress,
                p_move_date: form.movingDate,
                p_service_type: form.serviceType,
                p_property_size: needsSize ? form.propertySize : null,
                p_notes: form.notes,
            });

        setIsSubmitting(false);

        if (error) {
            console.error(error);
            setErrors({ submit: 'Something went wrong saving your request. Please try again.' });
        } else {
            setConfirmation({ refId: data, ...form });
            setCopied(false);
            window.scrollTo(0, 0);
        }
    };

    const reset = () => {
        setForm(EMPTY_FORM);
        setErrors({});
        setConfirmation(null);
    };

    const copyRef = async () => {
        try {
            await navigator.clipboard.writeText(confirmation.refId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    if (confirmation) {
        return (
            <div className="mx-auto max-w-2xl px-4 pt-32 pb-16 sm:px-6">
                <div className="rounded-3xl border border-[#E3E8EF] bg-white p-8 shadow-xl sm:p-10">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F6EE]">
                        <svg className="h-8 w-8 text-[#0B7A4B]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                    </div>

                    <h1 className="text-center text-2xl font-bold text-[#102A43] sm:text-3xl">Quote request received</h1>
                    <p className="mt-2 text-center text-sm text-[#526579]">
                        Thanks {confirmation.fullName.split(' ')[0]} — our team will confirm your move within one business day.
                    </p>

                    <div className="mt-7 rounded-2xl border border-dashed border-[#F4B942] bg-[#FFFBF2] p-5 text-center">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#8A6A1F]">Your reference ID</p>
                        <div className="mt-2 flex items-center justify-center gap-3">
                            <span className="text-3xl font-bold tracking-wider text-[#102A43]">{confirmation.refId}</span>
                            <button
                                type="button"
                                onClick={copyRef}
                                className="rounded-lg border border-[#E3D3A8] bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43] transition hover:bg-[#FDF3E0]"
                            >
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>

                    <dl className="mt-7 divide-y divide-[#EDF1F6] text-sm">
                        {[
                            ['Moving date', confirmation.movingDate],
                            ['Service', confirmation.serviceType],
                            ['Property size', confirmation.propertySize || '—'],
                            ['From', confirmation.pickupAddress],
                            ['To', confirmation.destinationAddress],
                            ['Email', confirmation.email],
                            ['Phone', confirmation.phone],
                        ].map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-6 py-3">
                                <dt className="shrink-0 text-[#8A99A8]">{label}</dt>
                                <dd className="text-right font-medium text-[#102A43]">{value}</dd>
                            </div>
                        ))}
                    </dl>

                    <button
                        type="button"
                        onClick={reset}
                        className="mt-8 w-full rounded-xl bg-[#F4B942] px-5 py-4 text-sm font-bold text-[#102A43] shadow-md transition hover:bg-[#E9AB2E]"
                    >
                        Submit another request
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#F5F7FA] min-h-screen pb-20">
            {/* Using your site's PageHeader for the perfect vibe */}
            <PageHeader
                title="Get a Free Quote"
                subtitle="Tell us about your move and we'll provide a fixed, no-obligation price."
            />

            <div className="mx-auto max-w-6xl px-4 mt-16 sm:px-6">
                <div className="grid gap-8 lg:grid-cols-3">

                    {/* Form Column */}
                    <form onSubmit={handleSubmit} noValidate className="lg:col-span-2">
                        <div className="rounded-3xl border border-[#E3E8EF] bg-white p-6 shadow-sm sm:p-10">

                            <h2 className="text-xl font-bold text-[#102A43]">Your details</h2>
                            <div className="mt-5 grid gap-5 sm:grid-cols-2">
                                <Field label="Full name" required error={errors.fullName}>
                                    <input type="text" value={form.fullName} onChange={update('fullName')} placeholder="Alex Morgan" className={inputClass(!!errors.fullName)} data-error={!!errors.fullName} />
                                </Field>
                                <Field label="Email address" required error={errors.email}>
                                    <input type="email" value={form.email} onChange={update('email')} placeholder="alex@example.com" className={inputClass(!!errors.email)} data-error={!!errors.email} />
                                </Field>
                                <Field label="Phone number" required error={errors.phone} hint="We'll only call about this quote.">
                                    <input type="tel" value={form.phone} onChange={update('phone')} placeholder="(415) 555-0132" className={inputClass(!!errors.phone)} data-error={!!errors.phone} />
                                </Field>
                            </div>

                            <h2 className="mt-10 text-xl font-bold text-[#102A43]">Move details</h2>
                            <div className="mt-5 grid gap-5 sm:grid-cols-2">
                                <Field label="Pickup address" required error={errors.pickupAddress}>
                                    <input type="text" value={form.pickupAddress} onChange={update('pickupAddress')} placeholder="Street, city, state, ZIP" className={inputClass(!!errors.pickupAddress)} data-error={!!errors.pickupAddress} />
                                </Field>
                                <Field label="Destination address" required error={errors.destinationAddress}>
                                    <input type="text" value={form.destinationAddress} onChange={update('destinationAddress')} placeholder="Street, city, state, ZIP" className={inputClass(!!errors.destinationAddress)} data-error={!!errors.destinationAddress} />
                                </Field>
                                <Field label="Preferred moving date" required error={errors.movingDate}>
                                    <input type="date" min={todayISO()} value={form.movingDate} onChange={update('movingDate')} className={inputClass(!!errors.movingDate)} data-error={!!errors.movingDate} />
                                </Field>
                                <Field label="Service type" required error={errors.serviceType}>
                                    <select value={form.serviceType} onChange={update('serviceType')} className={inputClass(!!errors.serviceType)} data-error={!!errors.serviceType}>
                                        <option value="">Select a service…</option>
                                        {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </Field>
                                {needsSize && (
                                    <Field label="Property size" required error={errors.propertySize}>
                                        <select value={form.propertySize} onChange={update('propertySize')} className={inputClass(!!errors.propertySize)} data-error={!!errors.propertySize}>
                                            <option value="">Select a size…</option>
                                            {PROPERTY_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </Field>
                                )}
                            </div>

                            <h2 className="mt-10 text-xl font-bold text-[#102A43]">Anything else?</h2>
                            <div className="mt-5">
                                <Field label="Additional notes" hint="Stairs, elevators, parking permits, fragile items…">
                                    <textarea rows={4} value={form.notes} onChange={update('notes')} placeholder="Tell us anything that will help us quote accurately." className={`${inputClass(false)} resize-none`} />
                                </Field>
                            </div>

                            {errors.submit && (
                                <div className="mt-6 rounded-xl bg-[#FDECEC] p-4 text-sm font-medium text-[#B42318]">
                                    {errors.submit}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="mt-8 w-full rounded-xl bg-[#F4B942] px-6 py-4 text-base font-bold text-[#102A43] shadow-md transition hover:bg-[#E9AB2E] disabled:opacity-50"
                            >
                                {isSubmitting ? 'Submitting…' : 'Get my free quote'}
                            </button>
                        </div>
                    </form>

                    {/* Right Sidebar - Matching the image card vibe from your screenshot */}
                    <aside className="space-y-6">

                        {/* Image Card matching your old contact form */}
                        <div className="relative overflow-hidden rounded-3xl bg-[#102A43] shadow-lg h-80 flex flex-col justify-end p-8 text-white">
                            <img
                                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                                alt="Moving truck"
                                className="absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-overlay"
                            />
                            <div className="relative z-10">
                                <h3 className="text-2xl font-bold">United States</h3>
                                <p className="mt-1 text-sm text-[#C6D3E0]">Dallas, Texas, USA</p>
                                <div className="mt-6 border-t border-white/20 pt-4 flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366]">
                                        <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                                    </div>
                                    <span className="font-semibold tracking-wide">+1 (555) 123-4567</span>
                                </div>
                            </div>
                        </div>

                        {/* Trust Card */}
                        <div className="rounded-3xl border border-[#E3E8EF] bg-white p-8 shadow-sm">
                            <h3 className="text-lg font-bold text-[#102A43]">Why HaulHaven?</h3>
                            <ul className="mt-5 space-y-4 text-sm text-[#526579]">
                                {['Fixed pricing — no surprise fees on moving day', 'Licensed, insured and background-checked crews', 'Free rescheduling up to 48 hours before your move'].map((item) => (
                                    <li key={item} className="flex gap-3 items-start">
                                        <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4B942]/20 text-[#102A43]">
                                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                        </span>
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                    </aside>
                </div>
            </div>
        </div>
    );
}