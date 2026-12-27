import {babelParse, parse as parseSFC} from '@vue/compiler-sfc';
import {FileReport} from '../../types';
import {model} from './Model';
import {getTemplateUsage} from './templateUsage';
import {getImports} from './imports';
import {getProps} from './props';
import {Stats} from 'fs';

export class VueComponent {
  private _filename = '';

  private _lastModifiedTime = 0;

  private _size = 0;

  private _props = '';

  private _children: FileReport[] = [];

  private _imports: string[] = [];

  private usage = new Map<string, boolean>();

  private _srcAttribute: string;

  constructor(filename: string, contents: string, stats?: Stats, absolutePath = filename) {
    this._filename = filename;
    this._lastModifiedTime = stats?.mtimeMs || 0;
    this._size = stats?.size || 0;

    const {descriptor, errors} = parseSFC(contents, {filename});

    for (const error of errors) {
      console.warn(filename, error.message);
    }

    this._srcAttribute = descriptor.script?.src || '';

    const blocks = [descriptor.script, descriptor.scriptSetup]
      .filter(block => block !== null)
      .sort((a, b) => a.loc.start.offset - b.loc.start.offset);

    for (const block of blocks) {
      if (block.src) {
        continue;
      }

      try {
        const ast = babelParse(block.content, {
          sourceType: 'module',
          plugins: ['decorators-legacy', 'typescript', ...(block.lang === 'ts' ? [] : ['jsx' as const])],
        });

        this._imports.push(...getImports(ast));
        if (model.templateUsage && block === descriptor.scriptSetup && descriptor.template && !errors.length) {
          this.usage = getTemplateUsage(ast, descriptor.template, filename);
        }

        this._props = getProps(ast, block.content, absolutePath) || this._props;
      } catch (error) {
        console.warn(`Could not parse script in ${filename}`, error);
      }
    }
  }

  public addChildReport(report: FileReport, source: string): void {
    const referenced = this.usage.get(source);

    if (referenced !== undefined && report.name.endsWith('.vue')) {
      report.referencedByTag = referenced;
    }

    this._children.push(report);
  }

  get imports(): string[] {
    return this._imports;
  }

  get srcAttribute(): string {
    return this._srcAttribute;
  }

  public getFileReport(isTest: boolean): FileReport {
    return {
      name: this._filename,
      props: this._props,
      size: this._size,
      lastModifiedTime: isTest ? 0 : Number(this._lastModifiedTime.toFixed(0)),
      children: this._children,
    };
  }
}
