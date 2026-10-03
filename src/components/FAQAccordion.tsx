import { LuChevronDown } from 'react-icons/lu';
import type { FAQ } from '@/content/pages';
import { cn } from '@/lib/utils';

// Native <details> keeps every answer in the DOM, so search engines index
// the full text even while a question is collapsed.
export default function FAQAccordion({
    FAQs,
    className,
}: {
    FAQs: FAQ[];
    className?: string;
}) {
    return (
        <div
            className={cn(
                'border-border bg-card divide-border w-full divide-y overflow-hidden rounded-2xl border',
                className,
            )}
        >
            {FAQs.map((faq) => (
                <details key={faq.title} className="group">
                    <summary className="hover:bg-accent/40 focus-visible:ring-ring/50 flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 text-left font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                        <h3 className="text-[15px] leading-6">{faq.title}</h3>
                        <LuChevronDown
                            className="text-muted-foreground mt-0.5 size-5 shrink-0 transition-transform duration-200 group-open:rotate-180"
                            aria-hidden
                        />
                    </summary>
                    <p className="text-muted-foreground px-5 pb-5 text-sm leading-6">
                        {faq.content}
                    </p>
                </details>
            ))}
        </div>
    );
}

export function FAQSection({
    FAQs,
    title = 'Frequently asked questions',
    className,
}: {
    FAQs: FAQ[];
    title?: string;
    className?: string;
}) {
    return (
        <section id="faq" className={cn('mx-auto w-full max-w-3xl', className)}>
            <h2 className="mb-5 text-2xl font-bold tracking-tight sm:text-[28px]">
                {title}
            </h2>
            <FAQAccordion FAQs={FAQs} />
        </section>
    );
}
