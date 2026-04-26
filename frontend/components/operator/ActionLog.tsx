"use client"

interface Action {
  timestamp: string
  action_type: string
  target: string
  zone: string
}

interface ActionLogProps {
  actions: Action[]
}

export function ActionLog({ actions }: ActionLogProps) {
  return (
    <div className="bg-zinc-200/80 border border-emerald-800/30 p-6">
      <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-800/60 mb-4">
        Action Log
      </h3>

      {actions.length === 0 ? (
        <div className="text-center py-4 text-emerald-800/50 font-mono text-sm">
          No actions logged yet
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-emerald-800/20">
                <th className="font-mono text-xs uppercase text-emerald-800/60 text-left py-2 px-3">Time</th>
                <th className="font-mono text-xs uppercase text-emerald-800/60 text-left py-2 px-3">Zone</th>
                <th className="font-mono text-xs uppercase text-emerald-800/60 text-left py-2 px-3">Action</th>
                <th className="font-mono text-xs uppercase text-emerald-800/60 text-left py-2 px-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((action, index) => (
                <tr key={index} className="border-b border-emerald-800/10">
                  <td className="font-mono text-xs text-emerald-800 py-2 px-3">
                    {new Date(action.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="font-mono text-xs text-emerald-900 uppercase py-2 px-3">
                    {action.zone}
                  </td>
                  <td className="font-mono text-xs text-emerald-900 uppercase py-2 px-3">
                    {action.action_type}
                  </td>
                  <td className="text-xs text-emerald-800/70 py-2 px-3 truncate max-w-xs">
                    {action.target}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
