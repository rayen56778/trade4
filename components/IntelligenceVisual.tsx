import React from 'react';
import { ChartBarSquareIcon, BuildingOffice2Icon, CubeIcon, ChatBubbleLeftRightIcon } from './icons';

const Layer: React.FC<{
    icon: React.ReactNode;
    title: string;
    className: string;
    style: React.CSSProperties;
}> = ({ icon, title, className, style }) => (
    <div
        className={`intelligence-layer absolute inset-0 rounded-xl border border-white/10 bg-brand-bg-dark/50 backdrop-blur-lg flex items-center p-4 ${className}`}
        style={style}
    >
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-brand-surface flex items-center justify-center mr-3 text-brand-accent">
            {icon}
        </div>
        <div>
            <p className="font-bold text-white text-sm">{title}</p>
            <p className="text-xs text-brand-text-secondary">Analysis Layer</p>
        </div>
    </div>
);


const IntelligenceVisual: React.FC = () => {
    return (
        <div className="intelligence-visual w-full h-full flex items-center justify-center">
            <div className="intelligence-layers relative w-64 h-48">
                <Layer
                    icon={<ChartBarSquareIcon className="w-5 h-5" />}
                    title="Technical Analysis"
                    className="layer-4"
                    style={{ transform: 'rotateX(50deg) translateZ(-36px)' }}
                />
                 <Layer
                    icon={<BuildingOffice2Icon className="w-5 h-5" />}
                    title="Fundamental Data"
                    className="layer-3"
                    style={{ transform: 'rotateX(50deg) translateZ(-24px)' }}
                />
                 <Layer
                    icon={<CubeIcon className="w-5 h-5" />}
                    title="On-Chain Data"
                    className="layer-2"
                    style={{ transform: 'rotateX(50deg) translateZ(-12px)' }}
                />
                 <Layer
                    icon={<ChatBubbleLeftRightIcon className="w-5 h-5" />}
                    title="Sentiment Analysis"
                    className="layer-1"
                    style={{ transform: 'rotateX(50deg) translateZ(0px)' }}
                />
            </div>
        </div>
    );
};

export default IntelligenceVisual;
