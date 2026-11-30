// @effinrich/figma-drift — Public API

// Core types
export type {
  ComponentManifest,
  PropDefinition,
  FigmaSnapshot,
  ColorBinding,
  SpacingValues,
  LayerSummary,
  DriftReport,
  DriftEntry,
  Difference,
  TokenDrift,
  ComponentMap,
  ComponentMapEntry,
  DesignToken,
  SyncResult,
  FigmaDesignContext,
  FigmaMetadata,
  FigmaVariableCollection,
  FigmaVariableGroup,
  FigmaVariable,
  FigmaSearchResult,
  UseFigmaResult,
  FigmaMCPAdapterOptions
} from './types'

// Engine — main orchestration
export {
  runDriftDetection,
  runSingleDriftDetection,
  runCodeToFigmaSync,
  runFigmaToCodeSync,
  runTokenSync,
  runStoryGeneration,
  runFullPipeline
} from './engine'
export type { SyncDirection, PipelineOptions, PipelineResult } from './engine'

// Manifest Extractor
export { extractManifest } from './manifest-extractor'
export type { ExtractManifestOptions } from './manifest-extractor'

// Variant Extraction Adapters
export {
  extractVariants,
  DEFAULT_VARIANT_EXTRACTORS,
  CvaVariantExtractor,
  TailwindVariantsExtractor,
  EmotionExtractor,
  StyledComponentsPropsExtractor,
  CssModulesExtractor
} from './variant-extractors'
export type {
  VariantExtractor,
  VariantExtractionResult
} from './variant-extractors'

// Snapshot Extractor
export { extractSnapshot } from './snapshot-extractor'

// Drift Detector
export { compareSingle, compareAll, formatDriftReport } from './drift-detector'

// Code-to-Figma Syncer
export { syncCodeToFigma } from './code-to-figma'

// Figma-to-Code Syncer
export { syncFigmaToCode } from './figma-to-code'

// Token Syncer
export {
  extractCSSTokens,
  extractCSSTokensFromString,
  extractThemeObjectTokens,
  extractFigmaTokens,
  compareTokens,
  syncTokenToFigma,
  syncTokenToCSS
} from './token-syncer'

// Color Token Sources
export {
  extractTokenReferencesFromClasses,
  flattenThemeColors,
  TailwindClassTokenSource,
  ThemeObjectTokenSource
} from './token-sources'
export type { ColorTokenSource, FlattenThemeOptions } from './token-sources'

// Story Generator
export { generateStory, mergeStories } from './story-generator'
export type { StoryGenOptions } from './story-generator'

// Component Map
export {
  loadComponentMap,
  saveComponentMap,
  initComponentMap,
  updateEntry,
  findEntry,
  findEntryByPath,
  getComponentMapPath
} from './component-map'

// Sync Logger
export {
  logSync,
  logSyncResult,
  logStoryResult,
  logDriftResult,
  logTokenResult,
  logInitResult,
  getSyncLogPath
} from './sync-logger'
export type { LogType, LogEntry } from './sync-logger'

// Color Utilities
export {
  parseColor,
  parseOKLCH,
  isColorValue,
  figmaRGBToHex,
  colorsMatch
} from './color-utils'

// Value Mapping
export {
  tailwindToPx,
  pxToTailwind,
  parseCssLength,
  parseArbitraryUtility,
  resolveTailwindTheme,
  buildScaleMaps,
  resolveSpacingRadiusMaps
} from './value-mapping'
export type {
  LengthResolveOptions,
  TailwindToPxOptions,
  ThemeScale,
  ResolvedTheme
} from './value-mapping'

// Configuration
export { loadConfig, resolveFileKey, extractFileKeyFromURL } from './config'
export type { FigmaDriftConfig } from './config'

// Constants
export { SPACING_MAP, RADIUS_MAP, TOKEN_PATTERN } from './constants'

// Figma MCP Adapter
export {
  FigmaMCPAdapter,
  FigmaMCPError,
  FigmaConnectionError,
  FigmaTruncationError,
  createFigmaMCPAdapter
} from './adapters/figma-mcp'
export type { MCPToolCaller, IFigmaMCPAdapter } from './adapters/figma-mcp'

// Fixture mode — run the pipeline with no Figma session
export { loadFixture, createFixtureCaller } from './fixture'
export type { FixtureFile, FixtureNode, FixtureSearchHit } from './fixture'

// Code Connect links — link components to Figma nodes offline
export {
  readCodeConnectLink,
  isCodeConnectFile,
  codeConnectComponentName,
  isStoryOrTestFile
} from './code-connect-links'
export type { CodeConnectLink } from './code-connect-links'
