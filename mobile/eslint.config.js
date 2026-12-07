// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', 'supabase/functions/*'],
  },
  {
    rules: {
      // Screens load data with `useEffect(() => { load(); }, [load])`, where `load` is async and
      // sets state after awaiting. The rule flags that pattern even though it is the documented
      // way to fetch on mount, so it stays off.
      'react-hooks/set-state-in-effect': 'off',
      // TypeScript already checks named imports, and this rule misses `export *` re-exports
      // (e.g. Notifications.AndroidImportance).
      'import/namespace': 'off',
    },
  },
]);
