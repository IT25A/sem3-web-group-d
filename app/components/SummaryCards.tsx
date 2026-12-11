type SummaryCard = {
    label: string;
    value: number | string;
};

export default function SummaryCards({ cards }: { cards: SummaryCard[] }) {
    return (
        <div className="grid grid-cols-3 gap-3">
            {cards.map(({ label, value }) => (
                <div key={label} className="week-summary-card flex flex-col justify-between px-4 py-3 rounded-xl border">
                    <span className="week-summary-label text-xs">{label}</span>
                    <span className="week-summary-value text-lg font-semibold">{value}</span>
                </div>
            ))}
        </div>
    );
}