import { CustomTemplateDefinition, TemplateRenderProps } from '../types/template';
import { TemplateRenderer } from '../features/canvas/TemplateRenderer';

export const createDynamicRenderer = (template: CustomTemplateDefinition) => {
  return (props: TemplateRenderProps) => <TemplateRenderer template={template} {...props} />;
};
