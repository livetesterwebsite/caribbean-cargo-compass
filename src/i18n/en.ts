export const en = {
  app: { name: "ShipMajor", poweredBy: "Powered by ShipMajor" },
  common: {
    search: "Search", save: "Save", cancel: "Cancel", add: "Add", edit: "Edit", delete: "Delete",
    export: "Export", exportExcel: "Excel", exportPdf: "PDF", columns: "Columns", savedFilters: "Saved filters",
    saveFilter: "Save current filter", noResults: "No results found", notAssigned: "Not assigned yet",
    rowsPerPage: "Rows per page", selected: "selected", savedJustNow: "Saved just now", saving: "Saving…",
    comingSoon: "This screen is planned and will be built in a later step.",
  },
  topbar: { searchPlaceholder: "Search BOL, container, customer, tracking…", notifications: "Notifications", theme: "Toggle theme", switchRole: "Switch role (prototype)" },
  roles: { superadmin: "Super Admin", staff: "Company Staff", agent: "Agent", customer: "Customer" },
};
export type Dict = typeof en;
export const t = en;
