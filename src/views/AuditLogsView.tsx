import { useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';

export function AuditLogsView() {
  const { getVisibleAuditLogs } = useAuth();
  const logs = getVisibleAuditLogs();
  const [query, setQuery] = useState('');

  const filtered = logs.filter((l) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      l.resourceType.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Audit History (Demo Mode)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Local chronological record of demo uploads, simulated reviews, consent grants,
            revocations, and blacklist actions.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by action, actor, resource..."
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit Events ({filtered.length})</CardTitle>
          <CardDescription>
            Persisted in browser localStorage for the active Demo Mode session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-10 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm text-slate-500">No audit events match your filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Timestamp</th>
                    <th className="py-2.5 pr-4 font-semibold">Action</th>
                    <th className="py-2.5 pr-4 font-semibold">Actor</th>
                    <th className="py-2.5 pr-4 font-semibold">Resource</th>
                    <th className="py-2.5 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pr-4 font-mono tabular-nums whitespace-nowrap text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold whitespace-nowrap text-cyan-700 dark:text-cyan-400">
                        {log.action}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {log.actorName}{' '}
                        <span className="text-slate-400">({log.actorRole})</span>
                      </td>
                      <td className="py-3 pr-4 font-mono whitespace-nowrap text-slate-500">
                        {log.resourceType}:{log.resourceId}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
