export function formatCount(
value: number | string | null | undefined
): string {
if (value == null || value === "") return "0";

const parsed = Number(value);

if (!Number.isFinite(parsed)) return "0";

const abs = Math.abs(parsed);
const sign = parsed < 0 ? "-" : "";

if (abs < 1000) {
return parsed.toString();
}

const format = (num: number) =>
Number.isInteger(num)
? num.toString()
: num.toFixed(1).replace(/.0$/, "");

if (abs < 1_000_000) {
return `${sign}${format(abs / 1_000)}K`;
}

if (abs < 1_000_000_000) {
return `${sign}${format(abs / 1_000_000)}M`;
}

if (abs < 1_000_000_000_000) {
return `${sign}${format(abs / 1_000_000_000)}B`;
}

return `${sign}${format(abs / 1_000_000_000_000)}T`;
}