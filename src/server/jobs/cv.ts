import { extractText } from "unpdf";

const MAX_FILE_SIZE = 5_000_000;

export function isSupportedCv(file: File | null): file is File {
  return Boolean(
    file && file.size <= MAX_FILE_SIZE && /[.](pdf|txt)$/i.test(file.name),
  );
}

export async function readCv(file: File) {
  const content = /\.pdf$/i.test(file.name)
    ? (
        await extractText(new Uint8Array(await file.arrayBuffer()), {
          mergePages: true,
        })
      ).text
    : await file.text();
  return content.trim();
}
