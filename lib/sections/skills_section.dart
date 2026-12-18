import 'package:flutter/material.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import '../widgets/cursor/cursor_region.dart';
import '../widgets/reveal.dart';
import '../widgets/section_header.dart';
import '../widgets/section_shell.dart';

class SkillsSection extends StatelessWidget {
  const SkillsSection({super.key});

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);
    return SectionShell(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionHeader('Capabilities'),
          SizedBox(height: isMobile ? 12 : 24),
          Reveal(
            child: Text(
              'THE STACK I BUILD WITH',
              style: AppText.display(
                size: Responsive.value(
                  context,
                  mobile: 33,
                  tablet: 44,
                  desktop: 56,
                ),
                height: 1.05,
              ),
            ),
          ),
          SizedBox(height: isMobile ? 24 : 56),
          ...[
            for (var i = 0; i < ResumeData.skillGroups.length; i++)
              Reveal(
                delay: Duration(milliseconds: 60 * i),
                child: _SkillGroupRow(
                  group: ResumeData.skillGroups[i],
                  isLast: i == ResumeData.skillGroups.length - 1,
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _SkillGroupRow extends StatelessWidget {
  const _SkillGroupRow({required this.group, required this.isLast});
  final SkillGroup group;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);

    final title = Text(
      group.title,
      style: AppText.label(
        size: 15,
        color: AppColors.muted,
        weight: FontWeight.w600,
      ),
    );

    // Phones: a wall of pills is slow to read, so the names run as text.
    if (isMobile) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 18),
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: AppColors.line)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            title,
            const SizedBox(height: 6),
            // One text per skill, so "CI/CD" and friends never split.
            Wrap(
              spacing: 6,
              children: [
                for (final s in group.skills)
                  Text(
                    s == group.skills.last ? s : '$s,',
                    style: AppText.sans(
                      size: 18,
                      height: 1.5,
                      weight: FontWeight.w600,
                    ),
                  ),
              ],
            ),
          ],
        ),
      );
    }

    final chips = Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [for (final s in group.skills) _SkillChip(label: s)],
    );

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 32),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(color: AppColors.line),
          bottom: isLast ? BorderSide(color: AppColors.line) : BorderSide.none,
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 240, child: title),
          Expanded(child: chips),
        ],
      ),
    );
  }
}

class _SkillChip extends StatefulWidget {
  const _SkillChip({required this.label});
  final String label;

  @override
  State<_SkillChip> createState() => _SkillChipState();
}

class _SkillChipState extends State<_SkillChip> {
  bool _hover = false;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return CursorRegion(
      child: MouseRegion(
        onEnter: (_) => setState(() => _hover = true),
        onExit: (_) => setState(() => _hover = false),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
          decoration: BoxDecoration(
            color: _hover ? AppColors.ink : Colors.transparent,
            borderRadius: BorderRadius.circular(6),
            border: Border.all(
              color: _hover ? AppColors.ink : AppColors.lineStrong,
            ),
          ),
          child: Text(
            widget.label,
            style: AppText.sans(
              size: 15,
              weight: FontWeight.w600,
              color: _hover ? AppColors.background : AppColors.ink,
            ),
          ),
        ),
      ),
    );
  }
}
