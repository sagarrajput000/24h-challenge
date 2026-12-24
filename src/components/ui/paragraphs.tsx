export function Paragraphs({
  text,
  className = "text-[15px] leading-7 text-ink-soft sm:text-[16px]",
}: {
  text: string;
  className?: string;
}) {
  const chunks = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  if (chunks.length === 0) return null;

  return (
    <div className="space-y-4">
      {chunks.map((chunk, index) => (
        <p key={index} className={`${className} whitespace-pre-line`}>
          {chunk}
        </p>
      ))}
    </div>
  );
}
