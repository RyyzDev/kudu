import React from 'react';
import { Text, Linking, TextProps } from 'react-native';

interface HyperlinkTextProps extends TextProps {
  children?: React.ReactNode;
  text?: string;
  linkClassName?: string;
}

export function HyperlinkText({
  children,
  text,
  className = '',
  linkClassName = 'text-[#1877F2] underline font-bold',
  ...rest
}: HyperlinkTextProps) {
  const content = text ?? (typeof children === 'string' ? children : '');

  if (!content || typeof content !== 'string') {
    return (
      <Text className={className} {...rest}>
        {children}
      </Text>
    );
  }

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const elements: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = urlRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      elements.push(content.substring(lastIdx, match.index));
    }
    let url = match[0];
    let trailing = '';
    const trailingMatch = url.match(/[.,!?;:]+$/);
    if (trailingMatch) {
      trailing = trailingMatch[0];
      url = url.slice(0, -trailing.length);
    }

    const currentUrl = url;
    elements.push(
      <Text
        key={`link-${match.index}`}
        className={linkClassName}
        onPress={async () => {
          try {
            await Linking.openURL(currentUrl);
          } catch (err) {
            console.warn('Gagal membuka link:', err);
          }
        }}
      >
        {currentUrl}
      </Text>
    );

    if (trailing) {
      elements.push(trailing);
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < content.length) {
    elements.push(content.substring(lastIdx));
  }

  return (
    <Text className={className} {...rest}>
      {elements}
    </Text>
  );
}
