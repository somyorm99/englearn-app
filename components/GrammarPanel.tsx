'use client'

import type { TranslationResult } from '@/lib/supabase'

interface GrammarPanelProps {
  result: TranslationResult
}

export default function GrammarPanel({ result }: GrammarPanelProps) {
  const { grammar_structure, why_this_grammar } = result

  return (
    <div className="space-y-3">
      {/* Grammar Structure */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
          📐 โครงสร้างประโยค
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Subject', color: 'bg-blue-50 border-blue-200 text-blue-800', data: grammar_structure.subject },
            { label: 'Verb', color: 'bg-green-50 border-green-200 text-green-800', data: grammar_structure.verb },
            { label: 'Object', color: 'bg-amber-50 border-amber-200 text-amber-800', data: grammar_structure.object },
          ].map(({ label, color, data }) => (
            <div key={label} className={`rounded-lg border p-2.5 ${color}`}>
              <p className="text-xs font-bold opacity-70 mb-1">{label}</p>
              <p className="text-sm font-semibold leading-tight">{data.en || '—'}</p>
              <p className="text-xs opacity-70 mt-0.5">{data.th || '—'}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Why This Grammar */}
      <div className="bg-violet-50 rounded-xl border border-violet-100 p-4">
        <h3 className="text-xs font-bold text-violet-500 uppercase tracking-wider mb-2">
          💡 ทำไมถึงใช้ Grammar แบบนี้?
        </h3>
        <p className="text-slate-700 text-sm leading-relaxed">{why_this_grammar}</p>
      </div>
    </div>
  )
}
