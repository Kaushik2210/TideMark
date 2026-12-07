from datetime import date

import pandas as pd
import pytest

from tidemark import update
from tidemark.candidates import rank_chlorophyll


def test_window_stops_at_the_last_complete_month_across_year_end():
    # An unfinished month would be published as a partial figure or as "no usable scene".
    assert update.window(date(2026, 12, 1), 3) == ("2026-09", "2026-11")
    assert update.window(date(2027, 1, 5), 3) == ("2026-10", "2026-12")
    assert update.window(date(2026, 5, 31), 1) == ("2026-04", "2026-04")
    with pytest.raises(ValueError):
        update.window(date(2026, 5, 1), 0)


def test_month_range_is_inclusive():
    assert update.month_range("2026-11", "2027-02") == ["2026-11", "2026-12", "2027-01", "2027-02"]


def test_merge_keeps_old_months_and_new_wins():
    old = pd.DataFrame({"month": ["2016-01", "2016-02", "2026-10"], "v": [1, 2, 3]})
    new = pd.DataFrame({"month": ["2026-10", "2026-11"], "v": [30, 40]})
    out = update.merge_missing(new, old)
    assert out["month"].tolist() == ["2016-01", "2016-02", "2026-10", "2026-11"]
    assert out.set_index("month")["v"].to_dict() == {"2016-01": 1, "2016-02": 2, "2026-10": 30, "2026-11": 40}


def test_merge_with_empty_old_returns_new_unchanged():
    new = pd.DataFrame({"month": ["2026-11"], "v": [1]})
    assert update.merge_missing(new, pd.DataFrame()).equals(new)


def test_chlorophyll_ranking_includes_published_months_restored_after_a_cold_start():
    old = pd.DataFrame({
        "month": ["2026-07", "2026-08", "2026-09"],
        "status": ["ok", "ok", "ok"],
        "qc_contaminated": [False, False, True],
        "ndci_median": [0.25, 0.55, 0.99],
    })
    new = pd.DataFrame({
        "month": ["2026-10", "2026-11"],
        "status": ["ok", "ok"],
        "qc_contaminated": [False, False],
        "ndci_median": [0.20, 0.34],
    })
    ranked = rank_chlorophyll(update.merge_missing(new, old))
    assert ranked["ndci_top_decile_cut"].tolist() == pytest.approx([0.487] * 5)
    assert ranked.loc[ranked["chlorophyll_high_candidate"], "month"].tolist() == ["2026-08"]


def test_shrink_check_flags_lost_months_only():
    assert update.check_not_shrunk({"a": 10, "b": 5}, {"a": 11, "b": 5}) == []
    msgs = update.check_not_shrunk({"a": 10, "b": 5}, {"a": 4, "b": 5})
    assert len(msgs) == 1 and msgs[0].startswith("a:")
