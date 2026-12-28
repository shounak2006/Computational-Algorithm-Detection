import { lazy, Suspense, useState, type FormEvent } from "react";

const MathematicalScene = lazy(() =>
  import("./MathematicalScene").then((module) => ({
    default: module.MathematicalScene,
  })),
);
import {
  ArrowRight,
  Atom,
  Check,
  ChevronRight,
  CircleHelp,
  Cpu,
  Fingerprint,
  FlaskConical,
  GitBranch,
  LockKeyhole,
  Orbit,
  ShieldCheck,
  Sparkles,
  Waves,
  X,
  Zap,
} from "lucide-react";
import "./public-pages.css";

type ProviderId = "groq" | "gemini" | "anthropic";

type CredentialStatus = {
  provider: ProviderId;
  configured: boolean;
};

type PublicNavigation = (path: string) => void;

type LandingPageProps = {
  signedIn?: boolean;
  onNavigate: PublicNavigation;
};

type AuthPageProps = {
  mode: "login" | "signup";
  error: string | null;
  busy: boolean;
  onSubmit: (email: string, password: string) => Promise<void> | void;
  onNavigate: PublicNavigation;
};

type ProviderSetupPageProps = {
  credentialStatus: CredentialStatus[];
  credentialBusy: boolean;
  error: string | null;
  onSaveCredential: (provider: ProviderId, apiKey: string) => Promise<void> | void;
  onDeleteCredential: (provider: ProviderId) => Promise<void> | void;
  onContinue: () => void;
  onSkip: () => void;
};

const providers: {
  id: ProviderId;
  name: string;
  description: string;
  detail: string;
}[] = [
  {
    id: "groq",
    name: "Groq",
    description: "Fast inference for iterative research.",
    detail: "GroqCloud API key",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    description: "Explore ideas with Google's Gemini models.",
    detail: "Google AI API key",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Work with Claude models.",
    detail: "Anthropic API key",
  },
];

export function LandingPage({ signedIn = false, onNavigate }: LandingPageProps) {
  return (
    <main className="pm-public">
      <header className="pm-nav">
        <button className="pm-brand" onClick={() => onNavigate("/")} aria-label="PROMETHEUS home">
          <span className="pm-brand-mark"><Atom size={21} /></span>
          <span>PROMETHEUS</span>
        </button>
        <nav className="pm-nav-links" aria-label="Main navigation">
          <a href="#platform">Platform</a>
          <a href="#workflow">Workflow</a>
          <a href="#principles">Principles</a>
        </nav>
        <div className="pm-nav-actions">
          {signedIn ? (
            <button className="pm-button pm-button-primary pm-button-small" onClick={() => onNavigate("/workspace")}>
              Open workspace <ArrowRight size={15} />
            </button>
          ) : (
            <>
              <button className="pm-button pm-button-quiet pm-button-small" onClick={() => onNavigate("/login")}>
                Sign in
              </button>
              <button className="pm-button pm-button-primary pm-button-small" onClick={() => onNavigate("/signup")}>
                Get started <ArrowRight size={15} />
              </button>
            </>
          )}
        </div>
      </header>

      <section className="pm-hero">
        <div className="pm-hero-copy">
          <div className="pm-eyebrow"><span className="pm-live-dot" /> COMPUTATIONAL DISCOVERY ENVIRONMENT</div>
          <h1>Where algorithms<br />meet <span>possibility.</span></h1>
          <p className="pm-hero-description">
            A research environment for exploring computational problems,
            discovering algorithmic structures, and validating solutions with
            mathematical rigor.
          </p>
          <div className="pm-hero-actions">
            <button className="pm-button pm-button-primary pm-button-large" onClick={() => onNavigate(signedIn ? "/workspace" : "/signup")}>
              {signedIn ? "Enter workspace" : "Ignite your research"} <ArrowRight size={17} />
            </button>
            <button className="pm-button pm-button-outline pm-button-large" onClick={() => onNavigate(signedIn ? "/workspace" : "/login")}>
              <Orbit size={16} /> Enter the Athenaeum
            </button>
          </div>
          <div className="pm-hero-footnote">
            <ShieldCheck size={14} />
            Private research workspace · Bring your own AI provider keys
          </div>
        </div>

        <div className="pm-hero-art" aria-label="Abstract mathematical network visualization">
          <div className="pm-art-grid" />
          <div className="pm-art-glow" />
          <div className="pm-orbit pm-orbit-one" />
          <div className="pm-orbit pm-orbit-two" />
          <div className="pm-orbit pm-orbit-three" />
          <Suspense
            fallback={
              <div
                className="pm-three-scene"
                role="img"
                aria-label="Abstract mathematical network visualization"
              >
                <div className="pm-three-fallback" aria-hidden="true">
                  <svg className="pm-manifold" viewBox="0 0 640 520">
                    <defs>
                      <radialGradient id="pm-loading-core">
                        <stop offset="0%" stopColor="#b9fff5" stopOpacity=".9" />
                        <stop offset="100%" stopColor="#5ddfcf" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    {Array.from({ length: 13 }, (_, index) => {
                      const y = 100 + index * 25;
                      return (
                        <path
                          key={index}
                          d={`M 70 ${y} C 180 ${y - 100} 265 ${y + 120} 355 ${y - 5} S 505 ${y - 90} 580 ${y + 10}`}
                          fill="none"
                          stroke="#66d9f2"
                          strokeOpacity=".48"
                          strokeWidth="1"
                        />
                      );
                    })}
                    <circle cx="330" cy="255" r="118" fill="url(#pm-loading-core)" />
                    <circle cx="330" cy="255" r="54" fill="none" stroke="#9af6e7" strokeOpacity=".65" />
                    <circle cx="330" cy="255" r="8" fill="#c7fff6" />
                  </svg>
                </div>
              </div>
            }
          >
            <MathematicalScene fallback={
            <svg className="pm-manifold" viewBox="0 0 640 520" role="img" aria-label="Interconnected mathematical curves">
            <defs>
              <linearGradient id="pm-line-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#58e6d0" stopOpacity=".05" />
                <stop offset="50%" stopColor="#66d9f2" stopOpacity=".9" />
                <stop offset="100%" stopColor="#9a82ff" stopOpacity=".12" />
              </linearGradient>
              <radialGradient id="pm-core">
                <stop offset="0%" stopColor="#b9fff5" stopOpacity=".95" />
                <stop offset="35%" stopColor="#5ddfcf" stopOpacity=".42" />
                <stop offset="100%" stopColor="#5ddfcf" stopOpacity="0" />
              </radialGradient>
            </defs>
            {Array.from({ length: 17 }, (_, index) => {
              const y = 95 + index * 19;
              const curve = `M 70 ${y} C 180 ${y - 125} 265 ${y + 145} 355 ${y - 5} S 505 ${y - 110} 580 ${y + 10}`;
              return <path key={`h-${index}`} d={curve} fill="none" stroke="url(#pm-line-a)" strokeWidth=".9" opacity={0.24 + (index % 4) * 0.12} />;
            })}
            {Array.from({ length: 15 }, (_, index) => {
              const x = 100 + index * 30;
              return <path key={`v-${index}`} d={`M ${x} 70 C ${x - 90} 180 ${x + 115} 300 ${x - 8} 450`} fill="none" stroke="#79d9ed" strokeOpacity=".23" strokeWidth="1" />;
            })}
            <circle cx="330" cy="255" r="118" fill="url(#pm-core)" />
            <circle cx="330" cy="255" r="54" fill="none" stroke="#9af6e7" strokeOpacity=".55" />
            <circle cx="330" cy="255" r="35" fill="none" stroke="#b7a5ff" strokeOpacity=".75" strokeDasharray="3 7" />
            <circle cx="330" cy="255" r="8" fill="#c7fff6" />
            <path d="M 330 190 L 390 255 L 330 320 L 270 255 Z" fill="none" stroke="#b5a4ff" strokeOpacity=".7" />
            <path d="M 330 145 L 330 365 M 220 255 L 440 255" stroke="#9ceee4" strokeOpacity=".35" strokeDasharray="3 8" />
            <circle cx="390" cy="255" r="5" fill="#a99aff" />
            <circle cx="270" cy="255" r="4" fill="#72e7d5" />
            <circle cx="330" cy="190" r="4" fill="#72e7d5" />
            <circle cx="330" cy="320" r="4" fill="#a99aff" />
            </svg>
          } />
          </Suspense>
          <div className="pm-art-label pm-label-top"><span /> SEARCH SPACE / 01</div>
          <div className="pm-art-label pm-label-bottom">STRUCTURE EMERGES FROM COMPLEXITY</div>
          <div className="pm-art-coordinate">φ 1.6180<br />λ 0.7071<br />∑ 42.001</div>
          <div className="pm-art-card">
            <div className="pm-art-card-icon"><GitBranch size={16} /></div>
            <div><strong>Discovery engine</strong><small>Exploring solution spaces</small></div>
            <span className="pm-card-pulse" />
          </div>
        </div>
      </section>

      <div className="pm-trust-strip">
        <span>BUILT FOR DEEP WORK</span>
        <i />
        <span>DETERMINISTIC VALIDATION</span>
        <i />
        <span>AI-ASSISTED EXPLORATION</span>
        <i />
        <span>RESEARCHER IN CONTROL</span>
      </div>

      <section className="pm-section" id="platform">
        <div className="pm-section-heading">
          <div className="pm-eyebrow">THE ENVIRONMENT</div>
          <h2>More than an algorithm editor.</h2>
          <p>Move from a computational question to a structured investigation, with tools designed to support each stage.</p>
        </div>
        <div className="pm-feature-grid">
          <article className="pm-feature-card">
            <div className="pm-feature-icon"><Orbit /></div>
            <span className="pm-feature-index">01 / EXPLORE</span>
            <h3>Discover the space</h3>
            <p>Investigate graph structures, computational problems, and candidate algorithmic approaches.</p>
          </article>
          <article className="pm-feature-card">
            <div className="pm-feature-icon"><FlaskConical /></div>
            <span className="pm-feature-index">02 / EXPERIMENT</span>
            <h3>Test your hypotheses</h3>
            <p>Run reproducible experiments with explicit inputs, parameters, and recorded outcomes.</p>
          </article>
          <article className="pm-feature-card">
            <div className="pm-feature-icon"><ShieldCheck /></div>
            <span className="pm-feature-index">03 / VERIFY</span>
            <h3>Demand evidence</h3>
            <p>Separate exploratory AI suggestions from deterministic checks and mathematical verification.</p>
          </article>
        </div>
      </section>

      <section className="pm-workflow-section" id="workflow">
        <div className="pm-workflow-copy">
          <div className="pm-eyebrow">A RESEARCH LOOP</div>
          <h2>Question.<br /><span>Explore.</span><br />Verify.</h2>
          <p>Keep the reasoning process visible. PROMETHEUS brings problem exploration, algorithm experiments, AI assistance, and verification into one research workflow.</p>
          <button className="pm-text-link" onClick={() => onNavigate(signedIn ? "/workspace" : "/signup")}>
            {signedIn ? "Return to your workspace" : "Start your first investigation"} <ChevronRight size={17} />
          </button>
        </div>
        <div className="pm-workflow-steps">
          <div className="pm-step"><span>01</span><div><strong>Define the problem</strong><small>Describe the input, constraints, and objective.</small></div><CircleHelp /></div>
          <div className="pm-step"><span>02</span><div><strong>Explore candidates</strong><small>Compare structures, strategies, and hypotheses.</small></div><Sparkles /></div>
          <div className="pm-step"><span>03</span><div><strong>Run experiments</strong><small>Evaluate behavior using controlled parameters.</small></div><Cpu /></div>
          <div className="pm-step"><span>04</span><div><strong>Validate results</strong><small>Check claims against explicit criteria.</small></div><Check /></div>
        </div>
      </section>

      <section className="pm-principles" id="principles">
        <div className="pm-eyebrow">DESIGNED WITH INTENTION</div>
        <h2>Intelligence can suggest.<br /><span>Evidence must decide.</span></h2>
        <p>AI is a research assistant, not an oracle. Mathematical correctness remains grounded in explicit algorithms, reproducible experiments, and independent validation.</p>
        <div className="pm-principle-tags">
          <span><Fingerprint size={14} /> Account-based access</span>
          <span><LockKeyhole size={14} /> Encrypted provider credentials</span>
          <span><Waves size={14} /> Reproducible exploration</span>
        </div>
      </section>

      <footer className="pm-footer">
        <div className="pm-brand"><span className="pm-brand-mark"><Atom size={18} /></span><span>PROMETHEUS</span></div>
        <span>Computational discovery, with rigor.</span>
        <button className="pm-text-link" onClick={() => onNavigate(signedIn ? "/workspace" : "/signup")}>Get started <ArrowRight size={15} /></button>
      </footer>
    </main>
  );
}

export function AuthPage({ mode, error, busy, onSubmit, onNavigate }: AuthPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isSignup = mode === "signup";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit(email.trim(), password);
  };

  return (
    <main className="pm-auth-shell">
      <div className="pm-auth-decoration">
        <div className="pm-auth-orbit pm-auth-orbit-a" />
        <div className="pm-auth-orbit pm-auth-orbit-b" />
        <div className="pm-auth-orbit pm-auth-orbit-c" />
        <div className="pm-auth-center"><Atom size={54} strokeWidth={1} /></div>
        <div className="pm-auth-caption">A SPACE FOR COMPUTATIONAL DISCOVERY</div>
      </div>
      <section className="pm-auth-panel">
        <button className="pm-brand pm-auth-brand" onClick={() => onNavigate("/")}>
          <span className="pm-brand-mark"><Atom size={20} /></span><span>PROMETHEUS</span>
        </button>
        <div className="pm-auth-content">
          <div className="pm-eyebrow">{isSignup ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</div>
          <h1>{isSignup ? "Begin your research." : "Continue exploring."}</h1>
          <p>{isSignup ? "Create a private workspace for your computational investigations." : "Sign in to return to your research environment."}</p>
          <form className="pm-auth-form" onSubmit={submit}>
            <label htmlFor="pm-auth-email">Email address</label>
            <input
              id="pm-auth-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <label htmlFor="pm-auth-password">Password</label>
            <input
              id="pm-auth-password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? 12 : 1}
              maxLength={1024}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isSignup ? "At least 12 characters" : "Your password"}
            />
            {isSignup && <small className="pm-field-hint">Use at least 12 characters.</small>}
            {error && <div className="pm-form-error" role="alert">{error}</div>}
            <button className="pm-button pm-button-primary pm-button-large pm-auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"} {!busy && <ArrowRight size={17} />}
            </button>
          </form>
          <div className="pm-auth-switch">
            {isSignup ? "Already have an account?" : "New to PROMETHEUS?"}
            <button onClick={() => onNavigate(isSignup ? "/login" : "/signup")}>
              {isSignup ? "Sign in" : "Create an account"}
            </button>
          </div>
          <div className="pm-auth-security"><LockKeyhole size={14} /> Secure account session · Private by design</div>
        </div>
        <button className="pm-back-home" onClick={() => onNavigate("/")}> <X size={14} /> Back to home</button>
      </section>
    </main>
  );
}

export function ProviderSetupPage({
  credentialStatus,
  credentialBusy,
  error,
  onSaveCredential,
  onDeleteCredential,
  onContinue,
  onSkip,
}: ProviderSetupPageProps) {
  const [selected, setSelected] = useState<ProviderId>("groq");
  const [apiKey, setApiKey] = useState("");
  const selectedProvider = providers.find((provider) => provider.id === selected)!;
  const configured = credentialStatus.find((item) => item.provider === selected)?.configured ?? false;
  const configuredCount = credentialStatus.filter((item) => item.configured).length;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!apiKey.trim()) return;
    await onSaveCredential(selected, apiKey.trim());
    setApiKey("");
  };

  return (
    <main className="pm-setup-shell">
      <header className="pm-setup-header">
        <button className="pm-brand" onClick={onSkip}><span className="pm-brand-mark"><Atom size={20} /></span><span>PROMETHEUS</span></button>
        <button className="pm-button pm-button-quiet pm-button-small" onClick={onSkip}>Skip for now <ArrowRight size={15} /></button>
      </header>
      <section className="pm-setup-content">
        <div className="pm-setup-step">YOUR WORKSPACE <span /> OPTIONAL SETUP</div>
        <div className="pm-setup-icon"><Zap size={24} /></div>
        <h1>Bring your ideas<br />to life with AI.</h1>
        <p className="pm-setup-intro">Connect an AI provider to enable research assistance. Your API key is stored encrypted on the server and is never returned to the browser.</p>

        <div className="pm-provider-layout">
          <div className="pm-provider-list">
            <div className="pm-provider-list-heading">CHOOSE A PROVIDER</div>
            {providers.map((provider) => {
              const isConfigured = credentialStatus.find((item) => item.provider === provider.id)?.configured ?? false;
              return (
                <button
                  key={provider.id}
                  className={`pm-provider-option ${selected === provider.id ? "is-selected" : ""}`}
                  onClick={() => { setSelected(provider.id); setApiKey(""); }}
                  type="button"
                >
                  <span className={`pm-provider-symbol pm-provider-${provider.id}`}>{provider.name.slice(0, 1)}</span>
                  <span className="pm-provider-option-copy"><strong>{provider.name}</strong><small>{provider.description}</small></span>
                  {isConfigured ? <span className="pm-configured-mark"><Check size={14} /></span> : <ChevronRight size={16} className="pm-provider-chevron" />}
                </button>
              );
            })}
          </div>

          <form className="pm-provider-form" onSubmit={save}>
            <div className="pm-provider-form-top">
              <div><span className="pm-form-kicker">CONNECT PROVIDER</span><h2>{selectedProvider.name}</h2></div>
              {configured && <span className="pm-configured-pill"><Check size={13} /> CONFIGURED</span>}
            </div>
            <p>{selectedProvider.description} Add a key from your {selectedProvider.name} account to enable its models.</p>
            <label htmlFor="pm-provider-key">{selectedProvider.detail}</label>
            <input
              id="pm-provider-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              maxLength={4096}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={configured ? "Enter a new key to rotate it" : "Paste your API key"}
            />
            <div className="pm-provider-safe-note"><LockKeyhole size={14} /> Encrypted at rest. The saved key is never displayed.</div>
            {error && <div className="pm-form-error" role="alert">{error}</div>}
            <div className="pm-provider-form-actions">
              <button className="pm-button pm-button-primary" type="submit" disabled={credentialBusy || !apiKey.trim()}>
                {credentialBusy ? "Saving…" : configured ? "Replace API key" : "Save API key"} <ArrowRight size={15} />
              </button>
              {configured && (
                <button className="pm-button pm-button-danger" type="button" disabled={credentialBusy} onClick={() => void onDeleteCredential(selected)}>
                  Remove
                </button>
              )}
            </div>
            <div className="pm-provider-disclaimer">Saving stores the credential securely. Provider connectivity is determined when a model request is made.</div>
          </form>
        </div>

        <div className="pm-setup-footer">
          <span>{configuredCount} provider{configuredCount === 1 ? "" : "s"} connected</span>
          <div>
            <button className="pm-button pm-button-quiet" onClick={onSkip}>Set up later</button>
            <button className="pm-button pm-button-primary" onClick={onContinue}>Continue to workspace <ArrowRight size={15} /></button>
          </div>
        </div>
      </section>
      <footer className="pm-setup-bottom"><ShieldCheck size={14} /> Your research workspace remains available even if you skip AI setup.</footer>
    </main>
  );
}