import { useEmailRecords } from "@/hooks/use-dashboard";
import { useLocation } from "wouter";
import { 
  createColumnHelper, 
  flexRender, 
  getCoreRowModel, 
  useReactTable 
} from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import type { EmailRecord } from "@workspace/api-client-react";

const columnHelper = createColumnHelper<EmailRecord>();

function Badge({ children, variant }: { children: React.ReactNode, variant: 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray' }) {
  const variants = {
    red: "bg-red-500/10 text-red-500 border-red-500/20",
    orange: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    yellow: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    green: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    blue: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    purple: "bg-purple-500/10 text-purple-500 border-purple-500/20",
    gray: "bg-gray-500/10 text-gray-600 border-gray-500/20",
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
    cell: info => <span className="font-mono text-xs text-muted-foreground">{info.getValue()}</span>,
  }),
  columnHelper.accessor('subject', {
    header: 'Subject & Summary',
    cell: info => (
      <div className="flex flex-col min-w-[250px] max-w-[400px]">
        <span className="font-medium text-sm text-foreground truncate" dir="auto">{info.getValue()}</span>
        <span className="text-xs text-muted-foreground line-clamp-1" dir="auto">{info.row.original.aiSummary}</span>
      </div>
    ),
  }),
  columnHelper.accessor('priority', {
    header: 'Priority',
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Critical' ? 'red' : val === 'High' ? 'orange' : val === 'Medium' ? 'blue' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Open' ? 'blue' : val === 'In Progress' ? 'purple' : val === 'Delayed' ? 'red' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('slaStatus', {
    header: 'SLA',
    cell: info => {
      const val = info.getValue();
      const variant = val === 'Breached' ? 'red' : val === 'At Risk' ? 'orange' : val === 'Warning' ? 'yellow' : 'green';
      return <Badge variant={variant}>{val}</Badge>;
    }
  }),
  columnHelper.accessor('category', {
    header: 'Category',
    cell: info => <span className="text-sm whitespace-nowrap">{info.getValue()}</span>
  }),
  columnHelper.accessor('team', {
    header: 'Team / Owner',
    cell: info => (
      <div className="flex flex-col whitespace-nowrap">
        <span className="text-sm">{info.getValue()}</span>
        <span className="text-xs text-muted-foreground">{info.row.original.owner}</span>
      </div>
    )
  }),
  columnHelper.accessor('delayHours', {
    header: 'Delay',
    cell: info => {
      const val = info.getValue();
      return <span className={`text-sm ${val > 2 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>{val > 0 ? `${val}h` : '-'}</span>;
    }
  }),
  columnHelper.display({
    id: 'actions',
    cell: () => (
      <button className="p-1.5 hover:bg-accent/20 rounded-md text-muted-foreground hover:text-accent transition-colors" onClick={() => {}}>
        <ExternalLink className="w-4 h-4" />
      </button>
    )
  })
];

export function OperationsTable() {
  const { data = [] } = useEmailRecords();
  const [, setLocation] = useLocation();
  
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm flex flex-col overflow-hidden">
      <div className="p-5 border-b border-border flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Critical Mailbox Operations</h3>
        <button className="text-sm font-medium text-primary hover:text-primary-foreground transition-colors" onClick={() => {}}>
          View All
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id} className="bg-muted/50 border-b border-border">
                {headerGroup.headers.map(header => (
                  <th key={header.id} className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                    {flexRender(header.column.columnDef.header, header.getContext())}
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
