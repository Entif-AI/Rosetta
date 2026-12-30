import type { ExecutorContext } from '@nx/devkit';
import { checkHeaders, readHeadersConfig } from '../headers-check';

export interface HeadersCheckOptions {
  configPath: string;
  format?: 'text' | 'json';
}

export default async function headersCheckExecutor(
  options: HeadersCheckOptions,
  context: ExecutorContext
): Promise<{ success: boolean }> {
  try {
    if (
      options.format !== undefined &&
      options.format !== 'text' &&
      options.format !== 'json'
    )
      throw new Error('Unknown diagnostics format.');
    const config = readHeadersConfig(context.root, options.configPath);
    const result = checkHeaders(context.root, config);
    if (options.format === 'json')
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    else {
      for (const d of result.diagnostics)
        process.stderr.write(
          d.path +
            ': ' +
            d.code +
            (d.field ? ' [' + d.field + ']' : '') +
            ' — ' +
            d.detail +
            '\n'
        );
      for (const e of result.exempted)
        process.stdout.write(
          e.path + ': explicitly exempt — ' + e.reason + '\n'
        );
      process.stdout.write(
        'headers-check: ' +
          (result.success ? 'PASS' : 'FAIL') +
          '; scanned=' +
          result.scanned.length +
          '; exempt=' +
          result.exempted.length +
          '; diagnostics=' +
          result.diagnostics.length +
          '\n'
      );
    }
    return { success: result.success };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    if (options.format === 'json')
      process.stdout.write(
        JSON.stringify(
          {
            success: false,
            scanned: [],
            exempted: [],
            diagnostics: [
              { path: options.configPath, code: 'invalid-config', detail },
            ],
          },
          null,
          2
        ) + '\n'
      );
    else
      process.stderr.write(
        'headers-check: invalid config ' +
          options.configPath +
          ': ' +
          detail +
          '\n'
      );
    return { success: false };
  }
}
