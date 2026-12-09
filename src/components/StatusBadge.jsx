const STYLES = {
    New: 'bg-[#EAF2FB] text-[#102A43] ring-[#C9DDF2]',
    Pending: 'bg-[#FDF3E0] text-[#8A5A00] ring-[#F6E0B4]',
    Confirmed: 'bg-[#E6F6EE] text-[#0B7A4B] ring-[#BFE8D4]',
    Completed: 'bg-[#E9EDF2] text-[#526579] ring-[#D5DDE6]',
    Cancelled: 'bg-[#FDECEC] text-[#B42318] ring-[#F7CDCB]',
};

export default function StatusBadge({ status }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STYLES[status] || STYLES.New
                }`}
        >
            {status}
        </span>
    );
}