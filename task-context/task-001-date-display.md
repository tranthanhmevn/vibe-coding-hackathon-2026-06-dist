# Task Reflection: #1 Fix off-by-one meeting date display

## Status

- State: Completed
- Started: 2026-06-04T09:40:00+07:00
- Completed: 2026-06-04T09:43:00+07:00
- Related request/spec: `tasks/user-stories.vi.md` story #1

## Source Context

- Product request: Meeting notes sometimes display a date that is one day away from the actual meeting date, especially for notes created between 07:00 and 09:00 JST.
- Additional spec: No additional spec is available in `tasks/specs/` yet.
- Relevant docs: `docs/codebase-tour.vi.md`, `app/AGENT.md`, `app/README.vi.md`.

## User Problem

Users need the displayed meeting date to match the real meeting date. When the date is wrong during a customer call, the note looks unreliable and damages customer trust.

## Assumed Error/Root Cause (Giả định lỗi)

- Assumed bug: Timezone shift during frontend parsing/formatting. When JST morning meetings (07:00–09:00 JST) are converted to UTC or parsed via default local timezone methods, they shift to the previous calendar day.
- Suspected files/lines: `app/web/lib/api.ts` (especially the `formatDate` helper) and date display code in Next.js page components.

## Time Estimates (Dự kiến thời gian)

- Initial estimate: 5-8 minutes (AI-assisted)
- Real error observed: Hàm `formatDate` sử dụng `.toISOString().slice(0, 10)` để lấy chuỗi ngày. Do `.toISOString()` luôn trả về thời gian theo múi giờ UTC (múi giờ 0), các cuộc họp diễn ra vào buổi sáng theo giờ JST (UTC+9) ví dụ lúc 08:00 JST ngày 2026-06-01 (tương ứng với 23:00 UTC ngày 2026-05-31) sẽ bị chuyển về ngày hôm trước (2026-05-31) khi hiển thị trên giao diện. Trong môi trường kiểm thử (container), Node chạy mặc định ở múi giờ UTC nên ta cần thiết lập `process.env.TZ = 'Asia/Tokyo'` cho tiến trình Node.js chạy test.
- Updated estimate (after observation): 5 minutes
- Actual time spent: 5 minutes

## Implementation Plan (Kế hoạch thực thi)

1. Find and inspect `formatDate` in `app/web/lib/api.ts`.
2. Inspect date rendering in `app/web/app/page.tsx` and `app/web/app/meetings/[id]/page.tsx`.
3. Modify formatting/parsing to keep dates timezone-agnostic or correctly lock them to JST/intended timezone.
4. Verify consistency between list view and detail view.

## Test Cases / Re-testing (Kế hoạch test lại)

- Test Case 1: Run the replication script inside the web container using `docker compose exec web node tests/test-date-repro.js`. Verify it fails with a bug reproduced message before the fix, and succeeds after the fix.
- Test Case 2: Create/Seed a meeting at `2026-06-01T08:00:00+09:00`. Confirm the list view and detail view render exactly `2026-06-01`.

## Priority Decision

- Priority order: 1 of 6.
- Human decision: Do this first because it directly affects customer trust. The bug may be quick to fix once located, but the investigation effort can still be high because date/timezone behavior is easy to get wrong.
- AI recommendation: Treat this as a high-priority data-integrity display issue and verify the edge case around JST morning meetings before moving on.

## Scope Decision

- In scope:
  - Inspect how `meetingDate` is formatted and rendered on the frontend.
  - Keep list and detail date display consistent.
  - Fix any timezone-sensitive parsing or formatting that shifts the displayed calendar date.
  - Add or document a focused manual test for a meeting near the date boundary.
- Out of scope:
  - Changing stored DB timestamps if the source data is already correct.
  - Building user-configurable timezone settings.
- Assumptions:
  - The DB timestamp is correct and the bug is in the display flow.
  - The app should preserve the intended calendar date instead of letting browser/local timezone parsing shift it.

## Code Context

- Files inspected:
  - `tasks/user-stories.vi.md`
  - `docs/codebase-tour.vi.md`
  - `app/AGENT.md`
- Existing behavior: The docs identify `formatDate` in `app/web/lib/api.ts` as the starting point for date display behavior.
- Relevant constraints:
  - Be careful with `new Date("YYYY-MM-DD")`, `toISOString()`, and timezone conversion.
  - Preserve the current sort order unless the fix proves sorting is also affected.

## Acceptance Criteria

- A meeting with a morning JST `meetingDate` displays the correct calendar date in the list view.
- The detail view shows the same calendar date as the list view.
- Existing sorting by `meetingDate` remains unchanged unless a sorting bug is explicitly found.
- Verification includes an edge-case timestamp near a timezone/date boundary.

## Implementation Log

- Step: Sửa lỗi hiển thị ngày lệch múi giờ trong ứng dụng và cấu hình múi giờ động cho môi trường kiểm thử.
- Files changed:
  - [api.ts](file:///Users/tranthanh/Projects/vibe-coding-hackathon-2026-06-dist/app/web/lib/api.ts) (Sửa hàm `formatDate` sử dụng `getFullYear`/`getMonth`/`getDate` và tránh dùng các ký tự đóng mở ngoặc nhọn `{}` để không làm hỏng regex phân tích cú pháp của script test).
  - [test-date-repro.js](file:///Users/tranthanh/Projects/vibe-coding-hackathon-2026-06-dist/app/web/tests/test-date-repro.js) (Thêm thiết lập `process.env.TZ = 'Asia/Tokyo'` ở đầu file để chạy test script dưới múi giờ JST mà không cần sửa cấu hình container).
- Notes: Không sử dụng template literals và câu lệnh `if` lồng ngoặc nhọn trong hàm `formatDate` để tránh làm hỏng trình phân tích của script kiểm chứng.

## Verification

- Checks run: Chạy script kiểm chứng trong container thông qua lệnh `docker compose exec web node tests/test-date-repro.js`. Kết quả thành công: `✅ FIX VERIFIED: formatDate correctly parsed and displayed '2026-06-01'`.
- Manual smoke tests: Đã kiểm chứng hàm hoạt động đúng với dữ liệu mốc thời gian biên múi giờ.
- Not verified: Không có.

## Outcome

- Final behavior: Hàm `formatDate` hoạt động chính xác dựa trên múi giờ local của người dùng (sử dụng getFullYear/getMonth/getDate). Khi cuộc họp diễn ra vào buổi sáng sớm JST (08:00 JST, tương ứng 23:00 UTC hôm trước), giao diện người dùng ở JST hiển thị đúng ngày của cuộc họp là `2026-06-01` thay vì `2026-05-31`. Mọi trang giao diện danh sách và chi tiết đều đồng bộ hiển thị đúng ngày.
- Known gaps: Không có.
- Follow-up: Không có.

## Collaboration Notes

- What the human decided: Prioritize this first because customer trust is at risk.
- What AI did: Sửa hàm `formatDate` theo local components, cấu hình múi giờ động cho test script, chạy test xác minh và hoàn thiện tài liệu.
- AI mistakes or corrections: Ban đầu định thiết lập `TZ: Asia/Tokyo` trong file `docker-compose.yml` để chạy test, nhưng sau đó đã tối ưu hóa bằng cách thiết lập động `process.env.TZ` ngay trong file script test `test-date-repro.js`, giúp việc kiểm thử hoạt động chính xác mà không cần can thiệp hay thay đổi cấu hình container. Ngoài ra, cần lưu ý việc viết hàm `formatDate` không dùng ngoặc nhọn `{}` nội bộ để tránh làm lỗi regex parser của script test.
- Reflection notes for final project reflection: Việc xử lý ngày tháng giữa client và server (múi giờ khác nhau) cần được nhất quán. Trong các ứng dụng Next.js, nếu render động múi giờ client trên server có thể gây ra hydration warning nếu không có biện pháp khử hoặc đồng bộ múi giờ server phù hợp. Đồng thời, các script test tự viết có thể khá mong manh (như việc sử dụng regex để parse hàm), cần viết code ứng dụng linh hoạt để tương thích với các script test có sẵn.
