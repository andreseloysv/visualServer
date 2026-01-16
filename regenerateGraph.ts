import { DependencyGraphRegenerator } from '@shared/visualServer/DependencyGraphRegenerator';
import { HtmlDataExtractor } from '@shared/visualServer/HtmlDataExtractor';
import { TemplateProcessor } from '@shared/visualServer/TemplateProcessor';

const regenerator = new DependencyGraphRegenerator(new HtmlDataExtractor(), new TemplateProcessor());

regenerator.execute();
