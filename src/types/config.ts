import type { ConversionType, ConversionOptionsMap } from './conversions.js';

// Re-export ConversionType for external use
export type { ConversionType, ConversionOptionsMap };

/**
 * Configuration for ConversionToolsClient
 */
export interface ConversionToolsConfig {
  /** API token from https://conversiontools.io/profile */
  apiToken: string;

  /** Base URL for API (default: https://api.conversiontools.io/v1) */
  baseURL?: string;

  /** Request timeout in milliseconds (default: 300000 / 5 minutes) */
  timeout?: number;

  /** Number of retry attempts for failed requests (default: 3) */
  retries?: number;

  /** Initial delay between retries in milliseconds (default: 1000) */
  retryDelay?: number;

  /** HTTP status codes that should trigger retry (default: [408, 500, 502, 503, 504]) */
  retryableStatuses?: number[];

  /** Polling interval in milliseconds (default: 5000 / 5 seconds) */
  pollingInterval?: number;

  /** Maximum polling interval in milliseconds (default: 30000 / 30 seconds) */
  maxPollingInterval?: number;

  /** Polling backoff multiplier (default: 1.5) */
  pollingBackoff?: number;

  /** Webhook URL for task completion notifications */
  webhookUrl?: string;

  /** UserAgent string for HTTP requests */
  userAgent?: string;

  /** Upload progress callback */
  onUploadProgress?: (progress: ProgressEvent) => void;

  /** Download progress callback */
  onDownloadProgress?: (progress: ProgressEvent) => void;

  /** Conversion progress callback */
  onConversionProgress?: (progress: ConversionProgressEvent) => void;
}

/**
 * Progress event for uploads/downloads
 */
export interface ProgressEvent {
  /** Bytes loaded */
  loaded: number;

  /** Total bytes (if known) */
  total?: number;

  /** Percentage complete (0-100) */
  percent?: number;
}

/**
 * Progress event for conversion tasks
 */
export interface ConversionProgressEvent extends ProgressEvent {
  /** Task status */
  status: TaskStatus;

  /** Task ID */
  taskId: string;
}

/**
 * Input types for conversion
 */
export type ConversionInput =
  | string // File path
  | { path: string } // File path (explicit)
  | { url: string } // URL (for website conversions)
  | { stream: NodeJS.ReadableStream; filename?: string } // Stream
  | { buffer: Buffer; filename?: string } // Buffer
  | { fileId: string }; // Already uploaded file

/**
 * Options for convert() method
 */
export interface ConvertOptions<T extends ConversionType = ConversionType> {
  /** Conversion type (e.g., 'convert.xml_to_excel') */
  type: T;

  /** Input file/URL/stream/buffer */
  input: ConversionInput;

  /** Output file path (optional, defaults to current directory) */
  output?: string;

  /** Conversion-specific options */
  options?: T extends keyof ConversionOptionsMap
    ? ConversionOptionsMap[T]
    : Record<string, any>;

  /** Wait for completion (default: true) */
  wait?: boolean;

  /** Webhook URL for this specific task */
  callbackUrl?: string;

  /** Custom polling configuration */
  polling?: {
    interval?: number;
    maxInterval?: number;
    backoff?: number;
  };
}

/**
 * Task status values
 */
export type TaskStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'ERROR';

/**
 * Options for task.wait()
 */
export interface WaitOptions {
  /** Polling interval in milliseconds */
  pollingInterval?: number;

  /** Maximum polling interval in milliseconds */
  maxPollingInterval?: number;

  /** Maximum wait time in milliseconds (0 = no limit) */
  timeout?: number;

  /** Progress callback */
  onProgress?: (status: TaskStatusResponse) => void;
}

/**
 * Task status response from API
 */
export interface TaskStatusResponse {
  error: string | null;
  /** Conversion type (added in API 1.38.5; absent on older deployments) */
  type?: string;
  status: TaskStatus;
  file_id: string | null;
  conversionProgress: number;
  /** The converter's report on the task; absent when it has nothing to say */
  conversionResult?: ConversionResult | null;
}

/**
 * The converter's report on a task
 */
export interface ConversionResult {
  /**
   * Why a task failed, in words for the user, e.g. a plan limit with a link
   * to the plans. `error` holds only the code.
   */
  message?: string | null;
}

/**
 * Task creation request
 */
export interface TaskCreateRequest {
  type: string;
  options: {
    file_id?: string;
    url?: string;
    sandbox?: boolean;
    [key: string]: any;
  };
  callbackUrl?: string;
}

/**
 * A non-fatal problem with a task's options, reported when the task is created:
 * an option the converter ignored, or a value replaced with its default.
 */
export interface TaskWarning {
  /** e.g. `OPTIONS_IGNORED`, `OPTION_VALUE_REPLACED` */
  code: string;
  message: string;
  /** The option names the warning is about */
  options: string[];
}

/**
 * Task creation response
 */
export interface TaskCreateResponse {
  error: string | null;
  task_id: string;
  sandbox?: boolean;
  message?: string;
  /** Present only when the API changed or ignored something the request asked for */
  warnings?: TaskWarning[];
}

/**
 * File upload response
 */
export interface FileUploadResponse {
  error: string | null;
  file_id: string;
}

/**
 * File info response
 */
export interface FileInfo {
  preview: boolean;
  size: number;
  name: string;
  previewData?: string[];
}

/**
 * Rate limits from response headers
 */
export interface RateLimits {
  daily?: {
    limit: number;
    remaining: number;
  };
  monthly?: {
    limit: number;
    remaining: number;
  };
  fileSize?: number;
}

/**
 * File upload options
 */
export interface FileUploadOptions {
  /** Upload progress callback */
  onProgress?: (progress: ProgressEvent) => void;

  /**
   * File name stored with the upload. Defaults to the file's basename for a
   * path and to "file" for a Buffer or stream. Converters that carry the
   * input name into the result use it, e.g. as the PDF title of
   * convert.website_to_pdf when the page has no <title>.
   */
  filename?: string;
}

/**
 * User info response
 */
export interface UserInfo {
  error: string | null;
  email: string;
}
