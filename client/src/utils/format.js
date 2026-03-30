export const fmtNum = (n, decimals = 0) =>
  n == null ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: decimals });

export const fmtPct = (n, decimals = 1) =>
  n == null ? "—" : (n * 100).toFixed(decimals) + "%";

export const fmtGPA = (n) => (n == null ? "—" : Number(n).toFixed(2));

export const fmtCurrency = (n) =>
  n == null ? "—" : "¥" + Number(n).toLocaleString("en-US");

export const metricLabel = (metric) => {
  const map = {
    applicants_total: "Total Applicants",
    acceptance_rate: "Acceptance Rate",
    enrolled_total: "Enrolled Class",
    yield_rate: "Yield Rate",
    average_high_school_gpa: "Avg HS GPA",
  };
  return map[metric] || metric;
};

export const metricFormat = (metric, value) => {
  if (value == null) return "—";
  if (metric === "acceptance_rate" || metric === "yield_rate") return fmtPct(value);
  if (metric === "average_high_school_gpa") return fmtGPA(value);
  return fmtNum(value);
};
