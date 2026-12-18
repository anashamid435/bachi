/**
 * Whether test-only tools are on: every `/dev/...` route is registered only
 * then. On outside production; `TEST_TOOLS_ENABLED=true` turns them on in
 * production builds (and `false` off anywhere).
 */
export function testToolsOn(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.TEST_TOOLS_ENABLED === 'true') return true;
  if (env.TEST_TOOLS_ENABLED === 'false') return false;
  return env.NODE_ENV !== 'production';
}
