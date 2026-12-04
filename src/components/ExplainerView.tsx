import { useState, type FormEvent } from 'react';
import { AlertCircle, MessageSquareText, Send, Sparkles } from 'lucide-react';
import type { DispatchPlanResult, RoutePlanResult } from '../types';
import { getApiUrl, readApiError } from '../utils/api';

interface ExplainerViewProps {
  routePlan: RoutePlanResult | null;
  dispatchPlan: DispatchPlanResult | null;
}

const QUICK_PROMPTS = [
  "Explain today's waste route and microgrid plan simply for Ate Maria",
  'Which barangay stops should our trucks visit first and why?',
  'When is the safest time to charge the EV trucks without draining the battery?',
];

export function ExplainerView({ routePlan, dispatchPlan }: ExplainerViewProps) {
  const [question, setQuestion] = useState(QUICK_PROMPTS[0]);
  const [streaming, setStreaming] = useState(false);
  const [output, setOutput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runExplanation = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || streaming) return;

    setStreaming(true);
    setErrorMsg(null);
    setOutput('');

    try {
      const response = await fetch(getApiUrl('/api/explain'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          routePlan,
          dispatchPlan,
        }),
      });

      if (!response.ok) {
        const err = await readApiError(response, 'Failed to start AI explanation stream.');
        setErrorMsg(err.error);
        setStreaming(false);
        return;
      }

      if (!response.body) {
        setErrorMsg('Streaming response body is unavailable.');
        setStreaming(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const lines = evt.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const rawJson = line.slice(6).trim();
            if (!rawJson) continue;
            try {
              const parsed = JSON.parse(rawJson) as {
                text?: string;
                done?: boolean;
                error?: string;
              };
              if (parsed.error) {
                setErrorMsg(parsed.error);
              } else if (parsed.text) {
                setOutput((prev) => prev + parsed.text);
              }
            } catch {
              // Ignore partial non-JSON lines
            }
          }
        }
      }
    } catch {
      setErrorMsg('Network error while streaming explanation from GreenLoop.');
    } finally {
      setStreaming(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runExplanation(question);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-emerald-700">
          Plain-Language Barangay Briefing · Streaming AI
        </div>
        <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
          AI Coordinator Explainer
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Translates the active waste route and microgrid dispatch plans into clear, practical
          guidance for Ate Maria and the barangay team.
        </p>
      </div>

      {/* Active Plan Context Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600">
        <span className="font-semibold text-slate-800">Active Context:</span>
        <span>
          Route Plan:{' '}
          <strong className={routePlan ? 'text-emerald-700' : 'text-slate-500'}>
            {routePlan
              ? `${routePlan.routes.length} routes (${routePlan.total_energy_kwh} kWh)`
              : 'Not generated yet'}
          </strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <span>
          Microgrid Plan:{' '}
          <strong className={dispatchPlan ? 'text-sky-700' : 'text-slate-500'}>
            {dispatchPlan ? `${dispatchPlan.risk_level} Risk` : 'Not generated yet'}
          </strong>
        </span>
      </div>

      {/* Prompt Input & Quick Prompts */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={streaming}
              onClick={() => {
                setQuestion(prompt);
                runExplanation(prompt);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label htmlFor="explainer-input" className="block text-xs font-medium text-slate-700">
            Ask about the waste collection routes or microgrid schedule
          </label>
          <textarea
            id="explainer-input"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about today's route or solar-battery plan..."
            className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={streaming || !question.trim()}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {streaming ? 'Streaming Explanation...' : 'Explain Plan'}
            </button>
          </div>
        </form>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {/* Streaming Output Card */}
      <section
        aria-live="polite"
        className="min-h-[200px] rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          {streaming ? (
            <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <MessageSquareText className="h-4 w-4 text-sky-600" aria-hidden="true" />
          )}
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Coordinator Briefing
          </h2>
        </div>

        {output ? (
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {output}
            {streaming && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-emerald-600 align-text-bottom"
              />
            )}
          </div>
        ) : streaming ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
            <span>Preparing briefing for Ate Maria</span>
            <span
              aria-hidden="true"
              className="inline-block h-4 w-2 animate-pulse bg-emerald-600"
            />
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            Choose a quick prompt above or type your own question to receive a plain-language
            summary of today&apos;s waste collection and microgrid plan.
          </p>
        )}
      </section>
    </div>
  );
}
