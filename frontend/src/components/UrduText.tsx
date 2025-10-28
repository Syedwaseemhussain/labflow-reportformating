// src/components/UrduText.tsx
import React from 'react';

interface UrduTextProps {
    children: React.ReactNode;
    className?: string;
    as?: 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'p';
    align?: 'right' | 'center' | 'left';
}

export const UrduText: React.FC<UrduTextProps> = ({
    children,
    className = '',
    as: Component = 'span',
    align = 'right'
}) => {
    return (
        <Component
            className={`urdu-font ${className}`}
            style={{
                fontFamily: "'Alvi Nastaleeq Regular', 'Jameel Noori Nastaleeq', 'Segoe UI', sans-serif",
                direction: 'rtl',
                textAlign: align
            }}
        >
            {children}
        </Component>
    );
};