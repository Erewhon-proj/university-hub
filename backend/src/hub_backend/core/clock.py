"""The type of the clock that is passed to the code that needs the current moment."""

from collections.abc import Callable
from datetime import datetime

# Returns the current moment, with its time zone.
type Clock = Callable[[], datetime]
