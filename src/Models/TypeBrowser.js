export class TypeBrowser {
  constructor(pageSize = 20) {
    this.pageSize = pageSize;
    this.clear();
  }

  setType(type, names) {
    this.type = type;
    this.names = names;
    this.page = 0;
  }

  clear() {
    this.type = null;
    this.names = [];
    this.page = 0;
  }

  get items() {
    const start = this.page * this.pageSize;
    return this.names.slice(start, start + this.pageSize);
  }

  get pageCount() {
    return Math.ceil(this.names.length / this.pageSize);
  }

  get hasPrevious() {
    return this.page > 0;
  }

  get hasNext() {
    return this.page + 1 < this.pageCount;
  }

  next() {
    if (this.hasNext) this.page += 1;
  }

  previous() {
    if (this.hasPrevious) this.page -= 1;
  }
}
