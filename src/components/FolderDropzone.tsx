import { ArrowRight, FolderOpen, Play, UploadSimple } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import {
  projectFromDataTransfer,
  projectFromFileList,
  type BrowserProject,
} from '../utils/browserFiles';

interface FolderDropzoneProps {
  readonly disabled?: boolean;
  readonly onProject: (project: BrowserProject) => void;
  readonly onDemo: () => void;
  readonly onError: (message: string) => void;
}

export function FolderDropzone({
  disabled = false,
  onProject,
  onDemo,
  onError,
}: FolderDropzoneProps) {
  const { messages } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    inputRef.current?.setAttribute('webkitdirectory', '');
    inputRef.current?.setAttribute('directory', '');
  }, []);

  const acceptProject = (project: BrowserProject) => {
    if (project.files.length === 0) {
      onError(messages.errors.emptyFolder);
      return;
    }
    onProject(project);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (disabled) return;
    try {
      const project = await projectFromDataTransfer(event.dataTransfer);
      acceptProject(project);
    } catch {
      onError(messages.errors.dropUnsupported);
    }
  };

  return (
    <div className="scanner-shell" aria-label={messages.dropzone.regionLabel}>
      <div
        className={`dropzone${dragActive ? ' dropzone--active' : ''}`}
        data-testid="drop-zone"
        onDragEnter={(event) => {
          event.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragActive(false);
        }}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          className="sr-only"
          data-testid="folder-input"
          type="file"
          multiple
          disabled={disabled}
          aria-label={messages.dropzone.inputLabel}
          onChange={(event) => {
            if (event.target.files) acceptProject(projectFromFileList(event.target.files));
            event.target.value = '';
          }}
        />
        <div className="dropzone__icon" aria-hidden="true">
          {dragActive ? (
            <UploadSimple size={27} weight="bold" />
          ) : (
            <FolderOpen size={27} weight="duotone" />
          )}
        </div>
        <div className="dropzone__copy">
          <h2>{dragActive ? messages.dropzone.activeTitle : messages.dropzone.title}</h2>
          <p>{messages.dropzone.description}</p>
          <small>{messages.dropzone.limits}</small>
        </div>
        <button
          className="button button--primary dropzone__select"
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <FolderOpen size={18} weight="fill" aria-hidden="true" />
          <span>{messages.dropzone.select}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="scanner-shell__divider" aria-hidden="true">
        <span>{messages.dropzone.or}</span>
      </div>
      <button
        className="button button--secondary scanner-shell__demo"
        data-testid="demo-button"
        type="button"
        disabled={disabled}
        onClick={onDemo}
      >
        <Play size={17} weight="fill" aria-hidden="true" />
        {messages.dropzone.demo}
      </button>
    </div>
  );
}
