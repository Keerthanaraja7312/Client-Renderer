import React from 'react';
import { Canvas } from './Canvas';
import { type ComponentInstance } from '../index';
import { ProjectThemeProvider } from '../styles/ProjectThemeScope';
import type { ProjectTheme } from '../styles/projectTheme';

interface ViewPreviewProps {
    /** The list of component instances to render */
    instances: ComponentInstance[];
    /** Layout data for the grid */
    layouts: any;
    /** Optional: className for the container */
    className?: string;
    /** Project theme to render with (e.g. `document.projectTheme` of a published page). */
    theme?: ProjectTheme | null;
}

/**
 * A standalone component to render the view in preview mode.
 * It doesn't include any editing tools, toolbars, or settings panels.
 */
export const ViewPreview: React.FC<ViewPreviewProps> = ({
    instances,
    layouts,
    className = "",
    theme = null,
}) => {
    return (
        <div className={`w-full h-full bg-background overflow-x-hidden overflow-y-auto ${className}`}>
            <ProjectThemeProvider theme={theme}>
            <Canvas
                instances={instances}
                layouts={layouts}
                isPreview={true}
                onSelect={() => { }}
                onDelete={() => { }}
                onLayoutChange={() => { }}
                selectedId={null}
            />
            </ProjectThemeProvider>
        </div>
    );
};