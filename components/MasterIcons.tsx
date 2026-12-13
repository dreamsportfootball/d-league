import React from 'react';

// Official Master Icons Soft geometry; licenses in public/licenses/master-icons.txt.
// Only the selected assets are included. Native sizes retain upstream stroke weights.
type IconProps = Omit<React.SVGProps<SVGSVGElement>, 'children' | 'size'>;
const Icon = ({ size, children, ...props }: IconProps & { size: 16 | 20 | 24; children: React.ReactNode }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" stroke="currentColor" color="currentColor" strokeWidth={size / 16} strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit={3} focusable="false" aria-hidden="true" {...props}>{children}</svg>
);

// 16/soft/chevron-down.svg — upstream blob 71b3302ce6f4a7679ea5ffacbbc276a7a2b29422
export const ChevronDown = (props: IconProps) => (
  <Icon size={16} {...props}><path d="M6 3.5L10.3586 7.8586A0.2 0.2 0 0 1 10.3586 8.1414L6 12.5" transform="rotate(90 8 8)"/></Icon>
);

// 20/soft/chevron-down.svg — upstream blob 2d537b570c592a6a552a4cf9f4750a1e6b01db6d
export const ChevronDown20 = (props: IconProps) => (
  <Icon size={20} {...props}><path d="M7.5 4.5L12.8586 9.8586A0.2 0.2 0 0 1 12.8586 10.1414L7.5 15.5" transform="rotate(90 10 10)"/></Icon>
);

// 16/soft/check.svg — upstream blob 6a7852c89197030f998f9687fffea27a0a502b13
export const Check = (props: IconProps) => (
  <Icon size={16} {...props}><path d="M3 8L6.3532 11.3532A0.2 0.2 0 0 0 6.6412 11.3479L13 4.5"/></Icon>
);

// 16/soft/arrow-left.svg — upstream blob 89b01f9440a83728a186cfe9276959fab7f19b9f
export const ArrowLeft = (props: IconProps) => (
  <Icon size={16} {...props}><path d="M13.6362 7.5189A0.4947 0.4947 0 0 0 13.5 7.5L2.4755 7.5006A0.5 0.5 0 0 0 2.4266 8.4946L2.5 8.5H13.5A0.4947 0.4947 0 0 0 13.6362 8.4811A0.7009 0.7009 0 0 0 13.6362 7.5189Z" fill="currentColor" stroke="none" fillRule="evenodd" transform="rotate(180 8 8)"/><path d="M8 4.5L13.2348 7.8313A0.2 0.2 0 0 1 13.2348 8.1687L8 11.5" transform="rotate(180 8 8)"/></Icon>
);

// 16/soft/chevron-right.svg — upstream blob add10ee718c8036ace80ba8a896dc7828a4458a8
export const ChevronRight = (props: IconProps) => (
  <Icon size={16} {...props}><path d="M6 3.5L10.3586 7.8586A0.2 0.2 0 0 1 10.3586 8.1414L6 12.5"/></Icon>
);

// 20/soft/chevron-left.svg — upstream blob 4948d3999ecbec3875678c37fb6e98ec7b2ff9c5
export const ChevronLeft = (props: IconProps) => (
  <Icon size={20} {...props}><path d="M7.5 4.5L12.8586 9.8586A0.2 0.2 0 0 1 12.8586 10.1414L7.5 15.5" transform="rotate(180 10 10)"/></Icon>
);

// 20/soft/search.svg — upstream blob e71f809f4ab1c8b51beeea1ea42ba81c0808471d
export const Search = (props: IconProps) => (
  <Icon size={20} {...props}><circle cx="8.75" cy="8.75" r="5.75"/><path d="M12.8159 12.8159L17.5 17.5"/></Icon>
);

// 20/soft/x.svg — upstream blob a7a81959a745c9406c26b502c72e979e47a2025d
export const X20 = (props: IconProps) => (
  <Icon size={20} {...props}><path d="M5 5L15 15"/><path d="M5 15L15 5"/></Icon>
);

// 24/soft/x.svg — upstream blob f928751b0d333e2d223d89aea026f2cc741ba929
export const X = (props: IconProps) => (
  <Icon size={24} {...props}><path d="M6 6L18 18"/><path d="M6 18L18 6"/></Icon>
);

// 24/soft/menu.svg — upstream blob 68461840e9c599b2d0b08de7989d07b811d2321f
export const Menu = (props: IconProps) => (
  <Icon size={24} {...props}><path d="M4 8.5L20 8.5"/><path d="M4 15.5L20 15.5"/></Icon>
);
