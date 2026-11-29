import type { ReactNode } from "react";
import { cx } from "../lib/format";

export const Table = ({ caption, heads, children }: { caption: string; heads: string[]; children: ReactNode }) => (
  <div className="card overflow-x-auto">
    <table className="w-full border-collapse text-[13px]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="bg-bg">
          {heads.map((h) => <th key={h} scope="col" className="whitespace-nowrap border-b border-line px-u py-2 text-left text-xs font-medium text-mute">{h}</th>)}
        </tr>
      </thead>
      <tbody className="[&>tr:last-child>td]:border-0 [&>tr:hover]:bg-soft">{children}</tbody>
    </table>
  </div>
);
export const Td = ({ children, mono, className }: { children?: ReactNode; mono?: boolean; className?: string }) => (
  <td className={cx("whitespace-nowrap border-b border-line px-u py-3 align-middle", mono && "font-mono text-[12.5px]", className)}>{children}</td>
);
export const PageHeader = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-u">
    <div><h1 className="text-[30px] leading-tight tracking-tight">{title}</h1>{sub && <p className="mt-1 max-w-[64ch] text-mute">{sub}</p>}</div>
    {action}
  </div>
);
