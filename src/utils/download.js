/** Offers a data URL, blob or path as a file. */
export function save(source, name) {
  const url = source instanceof Blob ? URL.createObjectURL(source) : source, a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  if (url !== source) setTimeout(() => URL.revokeObjectURL(url), 10000);
}
