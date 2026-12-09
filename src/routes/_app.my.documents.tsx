import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Download, Eye, FileCheck2, FileText, PackageCheck, PenLine, Search, Ship, ClipboardCheck } from "lucide-react";
import { DOCUMENT_TYPES, getMyDocuments, signDocument, type CustomerDocument, type DocumentType } from "@/api/documents";
import { PORTAL_CUSTOMER } from "@/api/invoices";
import { PageHeader } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { SignaturePad, type SignaturePadHandle } from "@/components/app/SignaturePad";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { customerDocumentBlob, customerDocumentFilename } from "@/lib/customer-document-pdf";
import { deliverFile } from "@/lib/download";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_app/my/documents")({
  head: () => pageHead("My Documents", "Preview, download and sign your shipment documents."),
  component: Page,
});

const FILTERS = ["All", "Needs signature", "Signed"] as const;
const ICONS: Record<DocumentType, typeof FileText> = {
  "Bill of Lading": FileText,
  "Warehouse Receipt": PackageCheck,
  "Arrival Notice": Ship,
  "Delivery Receipt": ClipboardCheck,
};
const formatDate = (value: string) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Page() {
  const { data: documents, isLoading } = useQuery({ queryKey: ["documents", "mine"], queryFn: getMyDocuments });
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [preview, setPreview] = useState<CustomerDocument | null>(null);
  const [signing, setSigning] = useState<CustomerDocument | null>(null);

  const list = useMemo(() => (documents ?? []).filter((document) => {
    const matchesSearch = `${document.bol} ${document.type} ${document.order.consignee} ${document.order.port}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (type === "All" || document.type === type) && (filter === "All" || (filter === "Signed" ? document.signed : !document.signed));
  }), [documents, search, type, filter]);
  const signedCount = documents?.filter((document) => document.signed).length ?? 0;

  const download = (document: CustomerDocument) => {
    try {
      const blob = customerDocumentBlob(document);
      void deliverFile(blob, customerDocumentFilename(document));
      toast.success(`${document.type} ready to download`);
    } catch {
      toast.error("The PDF could not be created. Please try again.");
    }
  };

  return <>
    <PageHeader
      title="My Documents"
      crumbs={[{ label: "My account" }, { label: "Documents" }]}
      description="Download your shipping paperwork and sign documents when acknowledgement is needed."
    />

    <div className="mb-5 grid grid-cols-2 gap-3 sm:max-w-md">
      <div className="card-soft p-4"><p className="text-xs text-muted-foreground">Available documents</p><p className="mt-1 text-2xl font-semibold">{isLoading ? "—" : documents?.length}</p></div>
      <div className="card-soft border-l-4 border-brand-success p-4"><p className="text-xs text-muted-foreground">Signed</p><p className="mt-1 text-2xl font-semibold">{isLoading ? "—" : signedCount}</p></div>
    </div>

    <div className="card-soft mb-5 space-y-3 p-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input aria-label="Search documents" placeholder="Search by BOL, consignee or port" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="sm:w-56" aria-label="Filter document type"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="All">All document types</SelectItem>{DOCUMENT_TYPES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by signature status">
        {FILTERS.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={`rounded-full border px-3 py-1.5 text-sm ${filter === item ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>{item}</button>)}
      </div>
    </div>

    {isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-56" />)}</div> : list.length === 0 ? (
      <div className="card-soft flex flex-col items-center px-6 py-14 text-center">
        <FileCheck2 className="h-10 w-10 text-brand-info" />
        <h2 className="mt-4 text-lg font-semibold">No documents found</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">Try another search or filter. New documents appear here as your shipment moves forward.</p>
        <Button variant="outline" className="mt-4" onClick={() => { setSearch(""); setType("All"); setFilter("All"); }}>Clear filters</Button>
      </div>
    ) : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {list.map((document) => {
        const Icon = ICONS[document.type];
        return <article key={document.id} className="card-soft flex flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-info-tint text-brand-info"><Icon className="h-5 w-5" /></span>
              <div className="min-w-0"><h2 className="truncate font-semibold">{document.type}</h2><Link to="/my/shipments" className="text-sm text-primary hover:underline">{document.bol}</Link></div>
            </div>
            {document.signed ? <span className="inline-flex items-center gap-1 rounded-full border border-brand-success bg-brand-success-tint px-2 py-0.5 text-xs text-brand-success"><CheckCircle2 className="h-3 w-3" />Signed</span> : <span className="whitespace-nowrap rounded-full border border-brand-warning bg-brand-warning-tint px-2 py-0.5 text-xs text-on-warning dark:text-brand-warning">Needs signature</span>}
          </div>
          <dl className="my-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Consignee</dt><dd className="mt-0.5 truncate">{document.order.consignee}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Destination</dt><dd className="mt-0.5">{document.order.port}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Document date</dt><dd className="mt-0.5">{formatDate(document.issued)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Shipment status</dt><dd className="mt-1"><StatusBadge status={document.order.status} /></dd></div>
          </dl>
          <div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
            <Button variant="ghost" size="sm" onClick={() => setPreview(document)}><Eye />Preview</Button>
            <Button variant="outline" size="sm" onClick={() => download(document)}><Download />Download</Button>
            {!document.signed && <Button size="sm" onClick={() => setSigning(document)}><PenLine />Sign</Button>}
          </div>
        </article>;
      })}
    </div>}

    <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        {preview && <>
          <DialogHeader><DialogTitle>{preview.type}</DialogTitle><DialogDescription>{preview.bol} · Document preview</DialogDescription></DialogHeader>
          <DocumentPreview document={preview} />
          <DialogFooter className="gap-2">
            {!preview.signed && <Button onClick={() => { setSigning(preview); setPreview(null); }}><PenLine />Sign document</Button>}
            <Button variant="outline" onClick={() => download(preview)}><Download />Download PDF</Button>
          </DialogFooter>
        </>}
      </DialogContent>
    </Dialog>

    {signing && <SignatureDialog key={signing.id} document={signing} onClose={() => setSigning(null)} />}
  </>;
}

function DocumentPreview({ document }: { document: CustomerDocument }) {
  const { order } = document;
  return <div className="rounded-lg border bg-card p-5 text-sm shadow-sm sm:p-7">
    <div className="flex flex-col gap-2 border-b-4 border-brand-ink pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div><p className="text-lg font-bold">Caribbean Express Freight</p><p className="text-xs text-muted-foreground">Powered by ShipMajor</p></div>
      <div className="sm:text-right"><p className="font-semibold uppercase">{document.type}</p><p>{document.bol}</p></div>
    </div>
    <dl className="grid grid-cols-2 gap-4 py-4 sm:grid-cols-4">
      <div><dt className="text-xs text-muted-foreground">Account</dt><dd>{PORTAL_CUSTOMER.account}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Date</dt><dd>{formatDate(document.issued)}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Service</dt><dd>{order.serviceType}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Status</dt><dd>{order.status}</dd></div>
    </dl>
    <div className="grid gap-4 border-y py-4 sm:grid-cols-2">
      <div><h3 className="font-semibold text-brand-success">Shipper</h3><p>{order.shipper}</p><p className="text-muted-foreground">{order.city}, {order.state}</p><p>{order.shipperPhone}</p></div>
      <div><h3 className="font-semibold text-on-warning dark:text-brand-warning">Consignee</h3><p>{order.consignee}</p><p className="text-muted-foreground">{order.port} · {order.deliveryType}</p><p>{order.consigneePhone}</p></div>
    </div>
    <table className="mt-4 w-full"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="py-2">Qty</th><th>Commodity</th><th className="text-right">Weight</th><th className="text-right">Volume</th></tr></thead><tbody>{order.items.map((item, index) => <tr key={index} className="border-b"><td className="py-2">{item.qty}</td><td>{item.commodity}</td><td className="text-right">{item.weight} lb</td><td className="text-right">{item.cubicFeet} ft³</td></tr>)}</tbody></table>
    <div className="mt-5 rounded-md bg-muted/50 p-3">
      <h3 className="font-semibold">Customer acknowledgement</h3>
      {document.signed ? <div className="mt-2"><p className="flex items-center gap-2 text-brand-success"><CheckCircle2 className="h-4 w-4" />Signed by {document.signedBy}</p>{document.signatureDataUrl && <img src={document.signatureDataUrl} alt={`Signature of ${document.signedBy}`} className="mt-2 h-16 w-40 rounded bg-signature-pad object-contain object-left" />}<p className="mt-1 text-xs text-muted-foreground">{new Date(document.signedAt).toLocaleString("en-US")}</p></div> : <p className="mt-1 text-muted-foreground">Not signed yet. Use the Sign document button below.</p>}
    </div>
  </div>;
}

function SignatureDialog({ document, onClose }: { document: CustomerDocument; onClose: () => void }) {
  const cache = useQueryClient();
  const pad = useRef<SignaturePadHandle>(null);
  const [name, setName] = useState(PORTAL_CUSTOMER.name);
  const [agreed, setAgreed] = useState(false);
  const mutation = useMutation({
    mutationFn: () => {
      const signatureDataUrl = pad.current?.dataUrl();
      return signDocument(document.id, { signedBy: name, agreed, ...(signatureDataUrl ? { signatureDataUrl } : {}) });
    },
    onSuccess: (signedDocument) => {
      cache.setQueryData<CustomerDocument[]>(["documents", "mine"], (old) => old?.map((item) => item.id === signedDocument.id ? signedDocument : item));
      toast.success(`${document.type} signed successfully`);
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });
  const canSign = name.trim().length >= 3 && agreed && !mutation.isPending;
  return <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
    <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle>Sign {document.type}</DialogTitle><DialogDescription>{document.bol} · Your signature is stored for this demo session only.</DialogDescription></DialogHeader>
      <form onSubmit={(event) => { event.preventDefault(); if (canSign) mutation.mutate(); }} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="signer-name">Full name</Label><Input id="signer-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /><p className="text-xs text-muted-foreground">If you can’t draw, your typed full name will be used as your signature.</p></div>
        <div><Label>Draw your signature</Label><div className="mt-2"><SignaturePad ref={pad} /></div></div>
        <div className="flex items-start gap-3 rounded-md bg-muted/50 p-3">
          <Checkbox id="signature-agreement" checked={agreed} onCheckedChange={(value) => setAgreed(value === true)} />
          <Label htmlFor="signature-agreement" className="cursor-pointer font-normal leading-5">I agree that this signature confirms my acknowledgement of {document.type} for {document.bol}.</Label>
        </div>
        <DialogFooter className="gap-2"><Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button><Button type="submit" disabled={!canSign}><PenLine />{mutation.isPending ? "Signing…" : "Sign document"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
