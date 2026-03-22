import { useEmailRecords } from "@/hooks/use-dashboard";
import { useLocation } from "wouter";
import { 
  createColumnHelper, 
  flexRender, 
  getCoreRowModel, 
  getSortedRowModel,
  useReactTable,
  type SortingState
} from "@tanstack/react-table";
import { ExternalLink, ArrowUpDown } from "lucide-react";
import { useState } from "react";
import type { EmailRecord } from "@workspace/api-client-react";

const columnHelper = createColumnHelper<EmailRecord & { escalationLevel?: string }>();

function Badge({ children, variant }: { children: React.ReactNode, variant: 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray' }) {
  const variants = {
    red: "bg-destructive/10 text-destructive border-destructive/20",
    orange: "bg-brand-orange/10 text-brand-orange border-brand-orange/20",
    yellow: "bg-brand-orange/10 text-brand-orange border-brand-orange/20",
    green: "bg-brand-green/10 text-brand-green border-brand-green/20",
    blue: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
    purple: "bg-brand-purple-light/10 text-brand-purple-light border-brand-purple-light/20",
    gray: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${variants[variant]}`}>
      {children}
    </span>
  );
}

const columns = [
  columnHelper.accessor('id', {
    header: 'ID',
    enableSorting: true,
    cell: info => <span className="font-mono text-xs text-muted-foreground">{info.getValue()}</span>,
  }),
  columnHelper.accessor('subject', {
    header: 'Subject & Summary',
    enableSorting: true,
    cell: info => (
      <div className="flex flex-col min-w-[200px] max-w-[350px]">
        <span className="font-medium text-sm text-foreground truncate" dir="auto">{info.getValue()}</span>
        <span className="text-xs text-muted-foreground line-clamp-1" dir="auto">{info.row.original.aiSummary}</span>
      </div>
    ),
  }),
  columnHelper.accessor('priority', {
    header: 'Priority',
    enableSorting: true,
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Critical' ? 'red' : val === 'High' ? 'orange' : val === 'Medium' ? 'blue' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    enableSorting: true,
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Open' ? 'blue' : val === 'In Progress' ? 'purple' : val === 'Delayed' ? 'red' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('slaStatus', {
    header: 'SLA',
    enableSorting: true,
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Breached' ? 'red' : val === 'At Risk' ? 'orange' : val === 'Warning' ? 'yellow' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('category', {
    header: 'Category',
    enableSorting: true,
    cell: info => <span className="text-sm whitespace-nowrap">{info.getValue()}</span>
  }),
  columnHelper.accessor('team', {
    header: 'Team',
    enableSorting: true,
    cell: info => <span className="text-sm whitespace-nowrap">{info.getValue()}</span>
  }),
  columnHelper.accessor((row) => (row as any).escalationLevel || '-', {
    id: 'escalation',
    header: 'Escalation',
    enableSorting: true,
    cell: info => {
      const val = info.getValue() as string;
      if (!val || val === '-' || val === 'None') {
        return <span className="text-sm text-muted-foreground">-</span>;
      }
      const variant = val === 'VP' ? 'purple' : val === 'GM' ? 'red' : val === 'Director' ? 'orange' : 'yellow';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('delayHours', {
    header: 'Delay',
    enableSorting: true,
    cell: info => {
      const val = info.getValue();
      return <span className={`text-sm ${val > 2 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>{val > 0 ? `${val}h` : '-'}</span>;
    }
  }),
  columnHelper.display({
    id: 'actions',
    cell: () => (
      <button className="p-1.5 hover:bg-accent/20 rounded-md text-muted-foreground hover:text-accent transition-colors" onClick={(e) => e.stopPropagation()}>
        <ExternalLink className="w-4 h-4" />
      </button>
    )
  })
];

export function OperationsTable() {
  const { data = [] } = useEmailRecords();
  const [, setLocation] = useLocation();
  const [sorting, setSorting] = useState<SortingState>([]);
  
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm flex flex-col overflow-hidden">
      <div className="p-5 border-b border-border">
        <h3 className="text-lg font-semibold text-foreground">Critical Mailbox</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id} className="bg-muted/50 border-b border-border">
                {headerGroup.headers.map(header => (
                  <th 
                    key={header.id} 
                    className={`px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap ${header.column.getCanSort() ? 'cursor-pointer select-none hover:text-foreground' : ''}`}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className="hover:bg-muted/30 transition-colors group cursor-pointer"
                onClick={() => setLocation(`/email/${row.original.id}`)}
              >
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
