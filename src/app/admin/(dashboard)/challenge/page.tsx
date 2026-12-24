import { ChallengeForm } from "@/components/admin/challenge-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { getChallengeRow, resolveStatus } from "@/lib/data";
import { formatIstDateTime, toIstInput } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminChallengePage() {
  const challenge = await getChallengeRow();
  const status = resolveStatus(challenge);

  return (
    <div>
      <AdminPageHeader
        title="Challenge Settings"
        description="Everything that defines the challenge: title, description, target, the 24-hour window, the countdown and the status shown on the homepage."
      />

      <div className="mb-5 flex flex-wrap gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-[13px] text-ink-soft">
        <span>
          <span className="font-semibold text-ink">Resolved status:</span> {status.toUpperCase()}
        </span>
        <span className="text-ink-faint">|</span>
        <span>
          <span className="font-semibold text-ink">Window:</span>{" "}
          {formatIstDateTime(challenge.startAt)} → {formatIstDateTime(challenge.endAt)}
        </span>
      </div>

      <ChallengeForm
        title={challenge.title}
        description={challenge.description}
        targetAmount={challenge.targetAmount}
        startAtInput={toIstInput(challenge.startAt)}
        endAtInput={toIstInput(challenge.endAt)}
        statusMode={challenge.statusMode}
        countdownEnabled={challenge.countdownEnabled}
      />
    </div>
  );
}
