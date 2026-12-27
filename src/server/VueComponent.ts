import {parse as parseSFC} from '@vue/compiler-sfc';
import {FileReport} from '../../types';
import {parse, type AST} from 'vue-eslint-parser';
import {getImportDeclaration, getPropsDeclarationSyntax} from './utils';
import {Stats} from 'fs';

const parserOption = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  parser: '@typescript-eslint/parser',
};

export class VueComponent {
  private _filename = '';

  private _lastModifiedTime = 0;

  private _size = 0;

  private _props = '';

  private _children: FileReport[] = [];

  private _importDeclaration: AST.ESLintImportDeclaration[] = [];

  private _srcAttribute: string;

  constructor(filename: string, contents: string, stats?: Stats) {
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
        const program = parse(block.content, parserOption);

        this._importDeclaration.push(...getImportDeclaration(program.body));
        this._props = this.getProps(program.tokens || []) || this._props;
      } catch (error) {
        console.warn(`Could not parse script in ${filename}`, error);
      }
    }
  }

  private getProps(tokens: AST.Token[]): string {
    try {
      const propsDeclaration = getPropsDeclarationSyntax(tokens);

      if (propsDeclaration) {
        return propsDeclaration;
      }

      return '';
    } catch (err) {
      console.warn('failed to analyze props.');

      if (err instanceof Error) {
        console.error(err.message);
      }

      return '';
    }
  }

  public addChildReport(report: FileReport): void {
    this._children.push(report);
  }

  get importDeclaration(): AST.ESLintImportDeclaration[] {
    return this._importDeclaration;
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
