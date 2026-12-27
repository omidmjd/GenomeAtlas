from app.utils import chunks, normalize_name, short_hash, slugify


def test_normalize_name() -> None:
    assert normalize_name("Hereditary Breast Cancer") == "hereditary breast cancer"
    assert normalize_name("Breast-ovarian cancer, familial, 1") == "breast ovarian cancer familial 1"


def test_slugify() -> None:
    assert slugify("Primary Peritoneal Carcinoma") == "primary-peritoneal-carcinoma"
    assert slugify("E coli") == "e coli".replace(" ", "-")


def test_short_hash() -> None:
    assert len(short_hash("abc")) == 8
    assert short_hash("abc") == short_hash("abc")


def test_chunks() -> None:
    assert list(chunks([1, 2, 3, 4, 5], 2)) == [[1, 2], [3, 4], [5]]
