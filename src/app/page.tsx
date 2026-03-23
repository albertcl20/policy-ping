"use client";

import { useEffect, useMemo, useState } from "react";

type PolicyStatus = "draft" | "live" | "needs-reissue";
type TeamStatus = "pending" | "signed" | "overdue";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  team: string;
  status: TeamStatus;
  signedAt: string;
};

type Policy = {
  id: string;
  title: string;
  owner: string;
  version: string;
  status: PolicyStatus;
  effectiveDate: string;
  reissueReason: string;
  summary: string;
  requireRetest: boolean;
  members: TeamMember[];
};

type WorkspaceState = {
  company: string;
  notes: string;
  policies: Policy[];
  lastUpdated: string;
};

type Insight = {
  label: string;
  value: string;
  note: string;
};

const STORAGE_KEY = "policy-ping-v1";

const seedPolicies: Policy[] = [
  {
    id: crypto.randomUUID(),
    title: "Employee handbook",
    owner: "Lone",
    version: "2026.1",
    status: "live",
    effectiveDate: relativeDate(-14),
    reissueReason: "Annual refresh",
    summary: "Core handbook covering conduct, time off, harassment policy, and reporting channels.",
    requireRetest: false,
    members: [
      member("Mia Jensen", "mia@northfield.dk", "Operations", "signed", relativeDate(-10)),
      member("Jonas Bak", "jonas@northfield.dk", "Sales", "pending", ""),
      member("Clara Holm", "clara@northfield.dk", "Support", "overdue", ""),
    ],
  },
  {
    id: crypto.randomUUID(),
    title: "Remote work & security",
    owner: "David",
    version: "2026.3",
    status: "needs-reissue",
    effectiveDate: relativeDate(2),
    reissueReason: "New MFA and device rules",
    summary: "Laptop security, approved tools, VPN/MFA expectations, and home-office handling.",
    requireRetest: true,
    members: [
      member("Mia Jensen", "mia@northfield.dk", "Operations", "signed", relativeDate(-1)),
      member("Jonas Bak", "jonas@northfield.dk", "Sales", "pending", ""),
      member("Clara Holm", "clara@northfield.dk", "Support", "pending", ""),
    ],
  },
];

const seedState: WorkspaceState = {
  company: "Northfield Studio",
  notes: "We need a dead-simple way to publish policy updates, see who has signed, and chase the stragglers without pretending we need a whole HR suite.",
  policies: seedPolicies,
  lastUpdated: new Date().toISOString(),
};

export default function Home() {
  const initialState = useMemo(() => loadState() ?? seedState, []);
  const [company, setCompany] = useState(initialState.company);
  const [notes, setNotes] = useState(initialState.notes);
  const [policies, setPolicies] = useState<Policy[]>(initialState.policies);
  const [selectedPolicyId, setSelectedPolicyId] = useState(initialState.policies[0]?.id ?? "");
  const [copyState, setCopyState] = useState("");

  const selectedPolicy = policies.find((policy) => policy.id === selectedPolicyId) ?? policies[0] ?? null;
  const insights = useMemo(() => buildInsights(policies), [policies]);
  const digest = useMemo(() => buildDigest(company, policies, notes), [company, policies, notes]);
  const reminderQueue = useMemo(() => buildReminderQueue(selectedPolicy), [selectedPolicy]);

  useEffect(() => {
    const payload: WorkspaceState = {
      company,
      notes,
      policies,
      lastUpdated: new Date().toISOString(),
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [company, notes, policies]);

  useEffect(() => {
    if (!copyState) return;
    const timer = window.setTimeout(() => setCopyState(""), 1600);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  function addPolicy() {
    const nextPolicy: Policy = {
      id: crypto.randomUUID(),
      title: "New policy",
      owner: "HR",
      version: "2026.1",
      status: "draft",
      effectiveDate: relativeDate(7),
      reissueReason: "Explain what changed.",
      summary: "Write the plain-English summary people should actually read.",
      requireRetest: false,
      members: [member("New employee", "name@company.com", "Team", "pending", "")],
    };

    setPolicies((current) => [nextPolicy, ...current]);
    setSelectedPolicyId(nextPolicy.id);
  }

  function updatePolicy(id: string, patch: Partial<Policy>) {
    setPolicies((current) => current.map((policy) => (policy.id === id ? { ...policy, ...patch } : policy)));
  }

  function removePolicy(id: string) {
    setPolicies((current) => current.filter((policy) => policy.id !== id));
    if (selectedPolicyId === id) {
      const fallback = policies.find((policy) => policy.id !== id);
      setSelectedPolicyId(fallback?.id ?? "");
    }
  }

  function addMember(policyId: string) {
    setPolicies((current) =>
      current.map((policy) =>
        policy.id === policyId
          ? {
              ...policy,
              members: [...policy.members, member("New employee", "name@company.com", "Team", "pending", "")],
            }
          : policy,
      ),
    );
  }

  function updateMember(policyId: string, memberId: string, patch: Partial<TeamMember>) {
    setPolicies((current) =>
      current.map((policy) =>
        policy.id === policyId
          ? {
              ...policy,
              members: policy.members.map((person) => (person.id === memberId ? { ...person, ...patch } : person)),
            }
          : policy,
      ),
    );
  }

  function removeMember(policyId: string, memberId: string) {
    setPolicies((current) =>
      current.map((policy) =>
        policy.id === policyId
          ? {
              ...policy,
              members: policy.members.filter((person) => person.id !== memberId),
            }
          : policy,
      ),
    );
  }

  function resetDemo() {
    window.localStorage.removeItem(STORAGE_KEY);
    setCompany(seedState.company);
    setNotes(seedState.notes);
    setPolicies(seedState.policies);
    setSelectedPolicyId(seedState.policies[0]?.id ?? "");
  }

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setCopyState(label);
  }

  return (
    <main className="page-shell">
      <div className="page-grid">
        <section className="hero card">
          <div>
            <span className="eyebrow">Policy Ping</span>
            <h1>Handbook sign-offs without buying a whole HR cathedral.</h1>
            <p>
              Publish a policy, see who still has not signed, mark reissues when rules change, and generate exact reminder copy. It is built for small teams
              that need audit-friendly clarity, not enterprise wallpaper.
            </p>
          </div>

          <div className="metric-grid">
            {insights.map((item) => (
              <Metric key={item.label} label={item.label} value={item.value} note={item.note} />
            ))}
          </div>
        </section>

        <section className="workspace-grid">
          <div className="column-main">
            <section className="card stack-gap">
              <div className="section-header">
                <div>
                  <span className="eyebrow">Workspace</span>
                  <h2>Small-company policy control</h2>
                </div>
                <button className="ghost-button" type="button" onClick={resetDemo}>
                  Reset demo
                </button>
              </div>

              <label className="field">
                <span>Company name</span>
                <input className="input" value={company} onChange={(event) => setCompany(event.target.value)} />
              </label>

              <label className="field">
                <span>Operating note</span>
                <textarea
                  className="input textarea-sm"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Why are you updating policies right now?"
                />
              </label>
            </section>

            <section className="card stack-gap">
              <div className="section-header">
                <div>
                  <span className="eyebrow">Policies</span>
                  <h2>Track what is live, draft, or needs reissue</h2>
                </div>
                <div className="toolbar">
                  <button className="primary-button" type="button" onClick={addPolicy}>
                    Add policy
                  </button>
                  <button className="ghost-button" type="button" onClick={() => copy(digest, "digest")}>
                    Copy digest
                  </button>
                  {copyState ? <span className="copied-state">Copied {copyState}.</span> : null}
                </div>
              </div>

              <div className="policy-list">
                {policies.map((policy) => {
                  const pending = policy.members.filter((member) => member.status !== "signed").length;
                  const signed = policy.members.filter((member) => member.status === "signed").length;
                  return (
                    <button
                      key={policy.id}
                      type="button"
                      className={`policy-row ${selectedPolicy?.id === policy.id ? "policy-row-active" : ""}`}
                      onClick={() => setSelectedPolicyId(policy.id)}
                    >
                      <div>
                        <strong>{policy.title}</strong>
                        <p>
                          v{policy.version} · {policy.owner} · effective {policy.effectiveDate}
                        </p>
                      </div>
                      <div className="card-pill-row">
                        <span className={`pill status-${policy.status}`}>{policy.status.replace("-", " ")}</span>
                        <span className="pill subtle">{signed} signed</span>
                        <span className="pill subtle">{pending} open</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {selectedPolicy ? (
              <section className="card stack-gap">
                <div className="section-header">
                  <div>
                    <span className="eyebrow">Selected policy</span>
                    <h2>{selectedPolicy.title}</h2>
                  </div>
                  <button className="mini-danger" type="button" onClick={() => removePolicy(selectedPolicy.id)}>
                    Remove policy
                  </button>
                </div>

                <div className="brief-grid">
                  <label className="field">
                    <span>Title</span>
                    <input className="input" value={selectedPolicy.title} onChange={(event) => updatePolicy(selectedPolicy.id, { title: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>Owner</span>
                    <input className="input" value={selectedPolicy.owner} onChange={(event) => updatePolicy(selectedPolicy.id, { owner: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>Version</span>
                    <input className="input" value={selectedPolicy.version} onChange={(event) => updatePolicy(selectedPolicy.id, { version: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>Effective date</span>
                    <input
                      className="input"
                      type="date"
                      value={selectedPolicy.effectiveDate}
                      onChange={(event) => updatePolicy(selectedPolicy.id, { effectiveDate: event.target.value })}
                    />
                  </label>
                  <label className="field">
                    <span>Status</span>
                    <select
                      className="input"
                      value={selectedPolicy.status}
                      onChange={(event) => updatePolicy(selectedPolicy.id, { status: event.target.value as PolicyStatus })}
                    >
                      <option value="draft">Draft</option>
                      <option value="live">Live</option>
                      <option value="needs-reissue">Needs reissue</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Retest required</span>
                    <select
                      className="input"
                      value={selectedPolicy.requireRetest ? "yes" : "no"}
                      onChange={(event) => updatePolicy(selectedPolicy.id, { requireRetest: event.target.value === "yes" })}
                    >
                      <option value="no">No</option>
                      <option value="yes">Yes</option>
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>Why this version exists</span>
                  <input
                    className="input"
                    value={selectedPolicy.reissueReason}
                    onChange={(event) => updatePolicy(selectedPolicy.id, { reissueReason: event.target.value })}
                  />
                </label>

                <label className="field">
                  <span>Plain-English summary</span>
                  <textarea
                    className="input textarea-sm"
                    value={selectedPolicy.summary}
                    onChange={(event) => updatePolicy(selectedPolicy.id, { summary: event.target.value })}
                  />
                </label>
              </section>
            ) : null}

            {selectedPolicy ? (
              <section className="card stack-gap">
                <div className="section-header">
                  <div>
                    <span className="eyebrow">Sign-offs</span>
                    <h2>Roster and acknowledgment status</h2>
                  </div>
                  <button className="ghost-button" type="button" onClick={() => addMember(selectedPolicy.id)}>
                    Add employee
                  </button>
                </div>

                <div className="member-stack">
                  {selectedPolicy.members.map((person) => (
                    <article key={person.id} className="task-card">
                      <div className="task-top">
                        <input className="card-title-input" value={person.name} onChange={(event) => updateMember(selectedPolicy.id, person.id, { name: event.target.value })} />
                        <button className="mini-danger" type="button" onClick={() => removeMember(selectedPolicy.id, person.id)}>
                          Remove
                        </button>
                      </div>

                      <div className="task-meta-grid">
                        <label className="field compact-field">
                          <span>Email</span>
                          <input className="input" value={person.email} onChange={(event) => updateMember(selectedPolicy.id, person.id, { email: event.target.value })} />
                        </label>
                        <label className="field compact-field">
                          <span>Team</span>
                          <input className="input" value={person.team} onChange={(event) => updateMember(selectedPolicy.id, person.id, { team: event.target.value })} />
                        </label>
                        <label className="field compact-field">
                          <span>Status</span>
                          <select
                            className="input"
                            value={person.status}
                            onChange={(event) =>
                              updateMember(selectedPolicy.id, person.id, {
                                status: event.target.value as TeamStatus,
                                signedAt: event.target.value === "signed" && !person.signedAt ? today() : person.signedAt,
                              })
                            }
                          >
                            <option value="pending">Pending</option>
                            <option value="signed">Signed</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </label>
                        <label className="field compact-field">
                          <span>Signed at</span>
                          <input
                            className="input"
                            type="date"
                            value={person.signedAt}
                            onChange={(event) => updateMember(selectedPolicy.id, person.id, { signedAt: event.target.value })}
                          />
                        </label>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="column-side stack-gap">
            <section className="card stack-gap">
              <div className="section-header compact">
                <div>
                  <span className="eyebrow">Ops digest</span>
                  <h2>What HR actually needs to know</h2>
                </div>
              </div>
              <textarea readOnly className="input textarea-md monospace" value={digest} />
              <button className="primary-button" type="button" onClick={() => copy(digest, "ops digest")}>
                Copy ops digest
              </button>
            </section>

            <section className="card stack-gap">
              <div className="section-header compact">
                <div>
                  <span className="eyebrow">Reminder queue</span>
                  <h2>Exact follow-up copy</h2>
                </div>
              </div>

              <div className="signal-list">
                {reminderQueue.length ? (
                  reminderQueue.map((item) => (
                    <div key={item} className="signal signal-medium">
                      <p>{item}</p>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">No reminders to send for this policy.</div>
                )}
              </div>

              {reminderQueue.length ? (
                <button className="ghost-button" type="button" onClick={() => copy(reminderQueue.join("\n\n"), "reminders")}>
                  Copy reminders
                </button>
              ) : null}
            </section>

            <section className="card stack-gap">
              <div className="section-header compact">
                <div>
                  <span className="eyebrow">Why this niche can work</span>
                  <h2>The wedge</h2>
                </div>
              </div>
              <ul className="plain-list">
                <li>Small teams often need acknowledgment proof, but not a full HRIS or LMS.</li>
                <li>Most alternatives bury sign-off tracking inside broader training, comms, or compliance suites.</li>
                <li>The useful loop is tiny: publish, remind, prove.</li>
                <li>This MVP is honest: good for workflow clarity and demos, not yet an audit-grade system of record.</li>
              </ul>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value, note }: Insight) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function buildInsights(policies: Policy[]): Insight[] {
  const policyCount = policies.length;
  const needsReissue = policies.filter((policy) => policy.status === "needs-reissue").length;
  const everyone = policies.flatMap((policy) => policy.members);
  const pending = everyone.filter((member) => member.status !== "signed").length;
  const signedRate = everyone.length ? Math.round((everyone.filter((member) => member.status === "signed").length / everyone.length) * 100) : 0;

  return [
    { label: "Policies", value: `${policyCount}`, note: policyCount === 1 ? "One document under control" : "Active policy set" },
    { label: "Needs reissue", value: `${needsReissue}`, note: needsReissue ? "Rules changed, chase fresh sign-off" : "Nothing screaming for reissue" },
    { label: "Open acknowledgments", value: `${pending}`, note: pending ? "These are the people to chase" : "Everyone is covered" },
    { label: "Signed rate", value: `${signedRate}%`, note: signedRate >= 80 ? "Healthy enough" : "Still sloppy" },
  ];
}

function buildDigest(company: string, policies: Policy[], notes: string) {
  const lines = policies.map((policy) => {
    const signed = policy.members.filter((member) => member.status === "signed").length;
    const open = policy.members.length - signed;
    return `- ${policy.title} v${policy.version} (${policy.status}) — ${signed}/${policy.members.length} signed, ${open} still open. Reason: ${policy.reissueReason}.`;
  });

  const hottest = [...policies]
    .sort((a, b) => openCount(b) - openCount(a))
    .at(0);

  return [
    `${company} policy digest`,
    "",
    `Operating note: ${notes}`,
    `Top risk: ${hottest ? `${hottest.title} has ${openCount(hottest)} unresolved acknowledgments.` : "No active policies yet."}`,
    "",
    "Policies:",
    ...lines,
    "",
    "Next move:",
    hottest
      ? `Send reminders for ${hottest.title}, then confirm whether ${hottest.requireRetest ? "retest" : "simple re-sign"} is required before the effective date ${hottest.effectiveDate}.`
      : "Create the first policy and add the employee roster.",
  ].join("\n");
}

function buildReminderQueue(policy: Policy | null) {
  if (!policy) return [];
  return policy.members
    .filter((member) => member.status !== "signed")
    .map(
      (member) =>
        `${member.name} — Please review and acknowledge ${policy.title} v${policy.version} by ${policy.effectiveDate}. Reason for this update: ${policy.reissueReason}. ${policy.requireRetest ? "This update requires confirmation that you understood the changes." : "A simple acknowledgment is enough."}`,
    );
}

function member(name: string, email: string, team: string, status: TeamStatus, signedAt: string): TeamMember {
  return { id: crypto.randomUUID(), name, email, team, status, signedAt };
}

function loadState(): WorkspaceState | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed?.company || !Array.isArray(parsed.policies)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function openCount(policy: Policy) {
  return policy.members.filter((member) => member.status !== "signed").length;
}

function relativeDate(daysFromNow: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
