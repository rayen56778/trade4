import React from 'react';
import { glossaryTerms } from './Glossary';
import Tooltip from './Tooltip';

export const MarkdownRenderer: React.FC<{ text: string; }> = ({ text }) => {
    const glossaryRegex = new RegExp(`\\b(${Object.keys(glossaryTerms).join('|')})\\b`, 'gi');
    
    const renderWithTooltips = (line: string) => {
        const parts = line.split(glossaryRegex);
        return parts.map((part, index) => {
            const lowerCasePart = part.toLowerCase();
            const termDefinition = glossaryTerms[lowerCasePart];
            if (termDefinition) {
                return (
                    <Tooltip key={index} term={part} definition={termDefinition}>
                        {part}
                    </Tooltip>
                );
            }
            return part;
        });
    };

    const renderLine = (lineContent: string) => {
        const parts = lineContent.split(/(\*\*.*?\*\*|_.*?_)/g).filter(Boolean);
        const elements = parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i} className="text-slate-900 dark:text-brand-text">{renderWithTooltips(part.slice(2, -2))}</strong>;
            }
            if (part.startsWith('_') && part.endsWith('_')) {
                return <em key={i}>{renderWithTooltips(part.slice(1, -1))}</em>;
            }
            return renderWithTooltips(part);
        });
        return <>{elements}</>;
    };

    const renderContent = () => {
        const lines = text.split('\n');
        const elements: React.ReactElement[] = [];
        let listItems: React.ReactElement[] = [];

        const flushList = () => {
            if (listItems.length > 0) {
                elements.push(<ul key={`ul-${elements.length}`} className="list-disc pl-5 space-y-2">{listItems}</ul>);
                listItems = [];
            }
        };

        lines.forEach((line, index) => {
            let processedLine = line; 

            if (processedLine.trim().startsWith('* ')) {
                listItems.push(<li key={index}>{renderLine(processedLine.trim().substring(2))}</li>);
            } else if (processedLine.startsWith('### ')) {
                flushList();
                elements.push(<h4 key={index} className="text-md font-semibold mt-4 mb-2 text-slate-900 dark:text-brand-text">{renderLine(processedLine.substring(4))}</h4>);
            } else if (processedLine.startsWith('## ')) {
                flushList();
                elements.push(<h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-slate-900 dark:text-brand-text">{renderLine(processedLine.substring(3))}</h3>);
            } else if (processedLine.startsWith('# ')) {
                flushList();
                elements.push(<h2 key={index} className="text-xl font-bold mt-4 mb-2 text-slate-900 dark:text-brand-text">{renderLine(processedLine.substring(2))}</h2>);
            } else {
                flushList();
                 if (line.trim() !== '' || index < lines.length -1) {
                    elements.push(<p key={index} className="mb-3 min-h-[1em]">{renderLine(processedLine)}</p>);
                 }
            }
        });

        flushList();
        return elements;
    };

    return <div className="prose prose-sm max-w-none text-slate-600 dark:text-brand-text-secondary leading-relaxed">
        {renderContent()}
    </div>;
};