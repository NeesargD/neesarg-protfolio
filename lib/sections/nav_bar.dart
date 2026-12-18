import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import '../widgets/cursor/cursor_region.dart';
import '../widgets/spatial_button.dart';

class NavEntry {
  const NavEntry(this.label, this.onTap);
  final String label;
  final VoidCallback onTap;
}

/// A floating glass "island" nav — detached from the top edge, rounded-full,
/// blurred. (Deliberately NOT an edge-to-edge sticky bar.)
class NavBar extends StatelessWidget {
  const NavBar({
    super.key,
    required this.scrolled,
    required this.entries,
    required this.onLogoTap,
    required this.onResume,
  });

  final bool scrolled;
  final List<NavEntry> entries;
  final VoidCallback onLogoTap;
  final VoidCallback onResume;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);
    final gutter = Responsive.gutter(context);
    if (isMobile) {
      return _MobileBar(
        scrolled: scrolled,
        entries: entries,
        onLogoTap: onLogoTap,
        onResume: onResume,
      );
    }

    return Padding(
      padding: EdgeInsets.fromLTRB(gutter, 22, gutter, 0),
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxWidth: Responsive.maxContentWidth(context),
          ),
          // Solid, slightly translucent fill instead of a live BackdropFilter
          // blur — a backdrop blur re-blurs all scrolling content every frame
          // and is the single biggest cause of scroll jank on Flutter web.
          child: AnimatedContainer(
            duration: AppMotion.medium,
            curve: AppMotion.soft,
            height: 64,
            padding: const EdgeInsets.symmetric(horizontal: 28),
            decoration: BoxDecoration(
              color: Color.alphaBlend(
                AppColors.surface.withValues(alpha: scrolled ? 0.96 : 0.82),
                AppColors.background,
              ),
              borderRadius: BorderRadius.circular(6),
              border: Border.all(
                color: scrolled ? AppColors.lineStrong : AppColors.line,
              ),
              boxShadow: [
                // Soft, diffused ambient shadow — never a harsh drop.
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.07),
                  blurRadius: 24,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                _Brand(onTap: onLogoTap),
                Row(
                  children: [
                    for (final e in entries) ...[
                      _NavLink(entry: e),
                      const SizedBox(width: 30),
                    ],
                    _ResumePill(onTap: onResume),
                    const SizedBox(width: 14),
                    const _ThemeToggle(),
                    // Tablets are too narrow for the pill as well.
                    if (Responsive.isDesktop(context)) ...[
                      const SizedBox(width: 16),
                      _StatusPill(),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Phones get a plain bar across the top: solid once the page moves, so text
/// never shows through or around it, with everything else behind one button.
class _MobileBar extends StatelessWidget {
  const _MobileBar({
    required this.scrolled,
    required this.entries,
    required this.onLogoTap,
    required this.onResume,
  });

  final bool scrolled;
  final List<NavEntry> entries;
  final VoidCallback onLogoTap;
  final VoidCallback onResume;

  Future<void> _menu(BuildContext context) async {
    final go = await showGeneralDialog<VoidCallback>(
      context: context,
      barrierLabel: 'Close menu',
      barrierDismissible: true,
      barrierColor: Colors.transparent,
      transitionDuration: AppMotion.fast,
      transitionBuilder: (_, anim, _, child) =>
          FadeTransition(opacity: anim, child: child),
      pageBuilder: (_, _, _) =>
          _MenuSheet(entries: entries, onResume: onResume),
    );
    go?.call();
  }

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return AnimatedContainer(
      duration: AppMotion.fast,
      decoration: BoxDecoration(
        color: scrolled
            ? AppColors.background
            : AppColors.background.withValues(alpha: 0),
        border: Border(
          bottom: BorderSide(
            color: scrolled
                ? AppColors.line
                : AppColors.line.withValues(alpha: 0),
          ),
        ),
      ),
      padding: EdgeInsets.fromLTRB(
        24,
        MediaQuery.paddingOf(context).top + 4,
        12,
        4,
      ),
      child: SizedBox(
        height: 52,
        child: Row(
          children: [
            _Brand(onTap: onLogoTap),
            const Spacer(),
            TextButton(
              onPressed: onResume,
              style: TextButton.styleFrom(
                foregroundColor: AppColors.ink,
                minimumSize: const Size(48, 48),
              ),
              child: Text(
                'Resume',
                style: AppText.sans(
                  size: 16,
                  height: 1.2,
                  weight: FontWeight.w600,
                  color: AppColors.ink,
                ),
              ),
            ),
            IconButton(
              tooltip: 'Menu',
              onPressed: () => _menu(context),
              constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
              icon: Icon(Icons.menu, size: 26, color: AppColors.ink),
            ),
          ],
        ),
      ),
    );
  }
}

class _MenuSheet extends StatelessWidget {
  const _MenuSheet({required this.entries, required this.onResume});
  final List<NavEntry> entries;
  final VoidCallback onResume;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    void pick(VoidCallback then) => Navigator.of(context).pop(then);
    final isDark = context.isDarkTheme;

    return Material(
      color: AppColors.background,
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 4, 12, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                height: 52,
                child: Row(
                  children: [
                    _Brand(onTap: () => Navigator.of(context).pop()),
                    const Spacer(),
                    IconButton(
                      tooltip: 'Close menu',
                      onPressed: () => Navigator.of(context).pop(),
                      constraints: const BoxConstraints(
                        minWidth: 48,
                        minHeight: 48,
                      ),
                      icon: Icon(Icons.close, size: 26, color: AppColors.ink),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.only(top: 24, right: 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (final e in entries)
                        InkWell(
                          onTap: () => pick(e.onTap),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Text(
                              e.label.toUpperCase(),
                              style: AppText.display(size: 40, height: 1.1),
                            ),
                          ),
                        ),
                      const SizedBox(height: 28),
                      const Align(
                        alignment: Alignment.centerLeft,
                        child: SpatialButton(label: 'Explore in 3D'),
                      ),
                      const SizedBox(height: 20),
                      _MenuRow(
                        icon: Icons.description_outlined,
                        label: 'Resume (PDF)',
                        onTap: () => pick(onResume),
                      ),
                      _MenuRow(
                        icon: isDark
                            ? Icons.light_mode_outlined
                            : Icons.dark_mode_outlined,
                        label: isDark ? 'Light theme' : 'Dark theme',
                        onTap: () => context.toggleTheme?.call(),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MenuRow extends StatelessWidget {
  const _MenuRow({
    required this.icon,
    required this.label,
    required this.onTap,
  });
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Row(
          children: [
            Icon(icon, size: 22, color: AppColors.muted),
            const SizedBox(width: 14),
            Text(
              label,
              style: AppText.sans(
                size: 17,
                height: 1.3,
                weight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Brand extends StatelessWidget {
  const _Brand({required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return CursorRegion(
      label: 'top',
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 9,
            height: 9,
            decoration: BoxDecoration(
              color: AppColors.accent,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 11),
          Text(
            'Neesarg Darji',
            style: AppText.sans(
              size: 15,
              weight: FontWeight.w600,
              letterSpacing: -0.2,
            ),
          ),
        ],
      ),
    );
  }
}

/// Small "available" eyebrow pill, per the skill's eyebrow-tag guidance.
class _StatusPill extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AppColors.line),
      ),
      child: Text(
        'Open to work',
        style: AppText.label(
          size: 14,
          color: AppColors.ink,
          weight: FontWeight.w600,
        ),
      ),
    );
  }
}

/// Opens the resume PDF in a new tab.
class _ResumePill extends StatefulWidget {
  const _ResumePill({required this.onTap});
  final VoidCallback onTap;

  @override
  State<_ResumePill> createState() => _ResumePillState();
}

class _ResumePillState extends State<_ResumePill> {
  bool _hover = false;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return CursorRegion(
      label: 'open',
      onTap: widget.onTap,
      child: MouseRegion(
        onEnter: (_) => setState(() => _hover = true),
        onExit: (_) => setState(() => _hover = false),
        child: AnimatedContainer(
          duration: AppMotion.fast,
          curve: AppMotion.soft,
          padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
          decoration: BoxDecoration(
            color: _hover ? AppColors.ink : Colors.transparent,
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: AppColors.lineStrong),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Resume',
                style: AppText.sans(
                  size: 13,
                  weight: FontWeight.w600,
                  color: _hover ? AppColors.background : AppColors.ink,
                ),
              ),
              const SizedBox(width: 6),
              Icon(
                Icons.north_east,
                size: 13,
                color: _hover ? AppColors.background : AppColors.ink,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Light/dark toggle — a round button whose icon rotates/crossfades between a
/// moon (dark) and a sun (light).
class _ThemeToggle extends StatelessWidget {
  const _ThemeToggle();

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isDark = context.isDarkTheme;
    return CursorRegion(
      label: isDark ? 'light' : 'dark',
      onTap: context.toggleTheme,
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.lineStrong),
        ),
        child: AnimatedSwitcher(
          duration: AppMotion.medium,
          switchInCurve: AppMotion.expo,
          transitionBuilder: (child, anim) => RotationTransition(
            turns: Tween(begin: 0.6, end: 1.0).animate(anim),
            child: FadeTransition(opacity: anim, child: child),
          ),
          child: Icon(
            isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
            key: ValueKey(isDark),
            size: 17,
            color: AppColors.ink,
          ),
        ),
      ),
    );
  }
}

class _NavLink extends StatefulWidget {
  const _NavLink({required this.entry});
  final NavEntry entry;

  @override
  State<_NavLink> createState() => _NavLinkState();
}

class _NavLinkState extends State<_NavLink> {
  bool _hover = false;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return CursorRegion(
      onTap: widget.entry.onTap,
      child: MouseRegion(
        onEnter: (_) => setState(() => _hover = true),
        onExit: (_) => setState(() => _hover = false),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              widget.entry.label,
              style: AppText.sans(
                size: 14,
                weight: FontWeight.w600,
                color: _hover ? AppColors.ink : AppColors.muted,
              ),
            ),
            const SizedBox(height: 3),
            AnimatedContainer(
              duration: AppMotion.fast,
              curve: AppMotion.soft,
              height: 1.5,
              width: _hover ? 20 : 0,
              color: AppColors.accent,
            ),
          ],
        ),
      ),
    );
  }
}
