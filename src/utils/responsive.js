import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Shared responsive breakpoint & layout helper so Header, TabBar, MiniPlayer,
 * and screen grids adapt smoothly across compact phones (<360dp), standard phones,
 * landscape mode, and tablets (>=700dp).
 */
export function useResponsiveLayout(maxContainerWidth = 880) {
  const { width, height, fontScale } = useWindowDimensions();

  return useMemo(() => {
    const isSmallPhone = width < 360;
    const isMediumPhone = width >= 360 && width < 410;
    const isTablet = width >= 700;
    const isLandscape = width > height;

    const horizontalPadding = isTablet ? 24 : isSmallPhone ? 12 : 16;
    const contentWidth = Math.min(width, maxContainerWidth);
    const innerWidth = Math.max(240, contentWidth - horizontalPadding * 2);

    const gridColumns = isTablet ? 4 : width >= 330 ? 2 : 1;
    const gridGap = isSmallPhone ? 8 : 10;
    const gridItemWidth = Math.floor((innerWidth - gridGap * (gridColumns - 1)) / gridColumns);

    const scaleFont = (base) => {
      if (isSmallPhone) return Math.max(10, Math.round(base * 0.92));
      if (isTablet) return Math.round(base * 1.06);
      return base;
    };

    return {
      width,
      height,
      fontScale,
      isSmallPhone,
      isMediumPhone,
      isTablet,
      isLandscape,
      horizontalPadding,
      contentWidth,
      innerWidth,
      gridColumns,
      gridGap,
      gridItemWidth,
      scaleFont,
    };
  }, [width, height, fontScale, maxContainerWidth]);
}
