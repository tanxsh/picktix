interface TicketCardProps {
  children: React.ReactNode;
  className?: string;
}

export default function TicketCard({ children, className = "" }: TicketCardProps) {
  return (
    <div className={`ticket-notch rounded-md border border-edge bg-surface-1 ${className}`}>
      {children}
    </div>
  );
}

export function TicketDivider() {
  return (
    <div
      aria-hidden="true"
      className="ticket-divider relative mx-4"
    />
  );
}
