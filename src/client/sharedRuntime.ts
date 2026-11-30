// What the plugin pack shares with the client.
//
// The pack (built in the builder repo) does NOT contain its own copy of React
// or of the modules below, because they hold state or React contexts: a second
// copy inside the pack would not see the client's page state, language, etc.
// Instead the pack reads them from `window.__SKY__`, set here BEFORE the pack
// script runs.
//
// Keys under `shared` are the module path relative to src/ with every
// non-alphanumeric character turned into "_" - the same rule the builder's
// vite.plugins.config.ts uses (its SHARED list). To share another module, add
// it to BOTH places.
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as jsxRuntime from 'react/jsx-runtime';

import * as store_StateHub from '@/store/StateHub';
import * as store_StateHubContext from '@/store/StateHubContext';
import * as data_DataProvider from '@/data/DataProvider';
import * as api_datastoreApi from '@/api/datastoreApi';
import * as api_authApi from '@/api/authApi';
import * as lib_permissions from '@/lib/permissions';
import * as sky_view_builder_core_registry from '@/sky-view-builder/core/registry';
import * as sky_view_builder_core_navigation from '@/sky-view-builder/core/navigation';
import * as sky_view_builder_core_templateStore from '@/sky-view-builder/core/templateStore';
import * as sky_view_builder_styles_VisualStyleProvider from '@/sky-view-builder/styles/VisualStyleProvider';
import * as sky_view_builder_hooks_useFieldTranslations from '@/sky-view-builder/hooks/useFieldTranslations';
import * as sky_view_builder_store_domainDataStore from '@/sky-view-builder/store/domainDataStore';

export function exposeSharedRuntime(): void {
  (window as any).__SKY__ = {
    react: React,
    reactDom: ReactDOM,
    jsxRuntime,
    shared: {
      store_StateHub,
      store_StateHubContext,
      data_DataProvider,
      api_datastoreApi,
      api_authApi,
      lib_permissions,
      sky_view_builder_core_registry,
      sky_view_builder_core_navigation,
      sky_view_builder_core_templateStore,
      sky_view_builder_styles_VisualStyleProvider,
      sky_view_builder_hooks_useFieldTranslations,
      sky_view_builder_store_domainDataStore,
    },
  };
}
