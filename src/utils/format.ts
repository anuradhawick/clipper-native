// The date formatting (`yyyy-MM-dd HH:mm`, local time) and the title
// casing, as plain functions.

const pad = (value: number): string => value.toString().padStart(2, "0");

/** `yyyy-MM-dd HH:mm` in the local time zone; "" for a missing or invalid date. */
export const formatDate = (value: string | undefined | null): string => {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** The first letter of every word upper-cased. */
export const titleCase = (value: string): string =>
  value.replace(
    /\w\S*/g,
    (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
  );
