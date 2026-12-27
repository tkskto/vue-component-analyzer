/**
 * Data Type of one of Vue File.
 */
import {FileReport} from '../../types';
import {Model} from './model';

export class Seed {
  private _name: string; // file name

  private _props: string; // props string

  private referencedByTag?: boolean;

  private _fileSize: number; // this file size. (in byte)

  private _lastModifiedTime: number; // Last modified time of this file.

  private _count: number;

  private _children: Seed[] = []; // imported modules from this file.

  /**
   * @param file - filename
   * @param count - number of files reference this file.
   * @param _model - Model instance.
   */
  constructor(file: FileReport, count: number, private _model: Model) {
    this.referencedByTag = file.referencedByTag;
    this._name = file.name;
    this._props = file.props;
    this._fileSize = file.size;
    this._lastModifiedTime = file.lastModifiedTime;
    this._count = count;
  }

  private renderChildren(): string {
    let html = '';

    for (let i = 0, len = this._children.length; i < len; i++) {
      html += this._children[i].render();
    }

    return `<div class="group">
        ${html}
    </div>`;
  }

  private renderProps(): string {
    const text = this._props.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;');

    return text ? `<pre class="file__props">${text}</pre>` : '';
  }

  private renderMetaData(): string {
    let metaString = '';
    const fileSize = (this._fileSize / 1024).toFixed(2);
    const lastUpdated = this._lastModifiedTime === 0 ? 0 : this._model.getHowManyDaysAgo(new Date(this._lastModifiedTime));

    if (fileSize) {
      metaString += `<span class="file__meta meta__fileSize">FileSize: ${fileSize} KB</span>`;
    }

    metaString += `<span class="file__meta meta__lastUpdated">LastUpdated: ${lastUpdated} days ago</span>`;

    if (this.referencedByTag !== undefined) {
      metaString += `<span class="file__meta">Template tag: ${this.referencedByTag ? 'yes' : 'no'}</span>`;
    }

    return metaString;
  }

  private renderSummary(): string {
    let name = this._name;

    if (this._name.endsWith('.vue')) {
      name = `<svg class="icon" viewBox="0 0 128 128" width="24" height="24"><use xlink:href="#logo"></use></svg>${name}`;
    } else if (this._name.endsWith('.js')) {
      name = `<img class="icon" src="https://raw.githubusercontent.com/voodootikigod/logo.js/master/js.png" alt="">${name}`;
    } else if (this._name.endsWith('.ts')) {
      name = `<img class="icon" src="../dist/icon/icon-ts.png" alt="">${name}`;
    }

    return `<summary>${name}</summary>`;
  }

  private renderDetails(): string {
    const openAttribute = this._model.env === 'node' ? ' open' : '';

    return `<details class="detail"${openAttribute}>
        ${this.renderSummary()}
        ${this.renderProps()}
        ${this.renderMetaData()}
    </details>`;
  }

  public render(): string {
    const contents = this.renderDetails();
    let childHTML = '';
    let seedClassName = '';

    if (this._children.length > 0) {
      childHTML = this.renderChildren();
    } else {
      seedClassName = ' -no-child';
    }

    if (this.isJS()) {
      seedClassName += ' js';
    }

    if (this.isTS()) {
      seedClassName += ' ts';
    }

    return `<div class="seed${seedClassName}">
      <div class="file">
        <div class="filename">
          <div class="file__text">${contents}</div>
          ${this.getCountText()}
        </div>
      </div>
      ${childHTML}
    </div>`;
  }

  private getCountText(): string {
    if (this._count === 0) {
      return '';
    } else if (this._count === 1) {
      return '<span class="file__count">1 time referenced.</span>';
    }

    return `<span class="file__count">${this._count} times referenced.</span>`;
  }

  get children(): Seed[] {
    return this._children;
  }

  set children(value: Seed[]) {
    this._children = value;
  }

  /**
   * @return boolean
   */
  isJS(): boolean {
    return this._name.endsWith('.js');
  }

  /**
   * @return boolean
   */
  isTS(): boolean {
    return this._name.endsWith('.ts');
  }
}
