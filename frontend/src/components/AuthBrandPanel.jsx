import { GraduationCap, Users, CheckCircle2, BarChart3 } from 'lucide-react';

export function AuthBrandPanel() {
  const highlights = [
    {
      icon: Users,
      title: 'Consent-based group formation',
      description: 'Invite classmates by email or student ID with clear accept/decline invitations.',
    },
    {
      icon: CheckCircle2,
      title: 'Two-step submission verification',
      description: 'Prevent accidental confirmations with group-level audit timestamps and notes.',
    },
    {
      icon: BarChart3,
      title: 'Live professor analytics',
      description: 'Track group-wise and student-wise confirmations directly from PostgreSQL.',
    },
  ];

  return (
    <div className="auth-dot-grid relative hidden flex-col justify-between bg-slate-950 p-10 text-white lg:flex lg:w-[46%] xl:p-14">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white ring-1 ring-white/15">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="text-lg font-bold tracking-tight">Joineazy</p>
          <p className="text-xs text-slate-400">Assignment Management System</p>
        </div>
      </div>

      <div className="my-auto max-w-md space-y-8 py-12">
        <div>
          <p className="inline-flex items-center rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-inset ring-indigo-400/25">
            For Students &amp; Professors
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white">
            Coordinate group assignments without the spreadsheet chaos.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            One workspace to form teams, share OneDrive submission folders, confirm group uploads,
            and monitor progress in real time.
          </p>
        </div>

        <ul className="space-y-4">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-indigo-400 ring-1 ring-slate-800">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{item.title}</p>
                  <p className="text-xs leading-relaxed text-slate-400">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-xs text-slate-500">
        Joineazy tracks self-reported submission confirmations alongside external OneDrive folders.
      </p>
    </div>
  );
}
