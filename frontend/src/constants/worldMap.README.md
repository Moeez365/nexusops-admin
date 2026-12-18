# Customer map

Map paths derive from Natural Earth 1:110m admin-0 country polygons (public domain), projected to a 720 by 360 equirectangular SVG and rounded to one decimal place. Antarctica is omitted. Small territories may not appear; their customer counts remain in the country list.

Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson

Customer counts come from the existing paginated `/api/users` endpoint. The frontend filters registration dates using UTC bounds (7, 30, or 365 days), deduplicates IDs, and groups recognized address/profile countries. Unknown locations remain in the percentage denominator. Counts describe new registrations, not sessions or revenue; they can differ from asynchronously rolled-up dashboard KPIs. Failed page requests do not display partial totals.
