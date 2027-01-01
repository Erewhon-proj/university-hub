"""The Spotted channels to read, each of the whole university or of one department.

The channels and their bots are run by UNICT Devs (https://github.com/UNICT-DMI), who agreed
that this project reads them. A new channel, of a department or of the whole university, is one
more entry here, and the app needs no change. A channel is read only when its university, and its
department if any, are in the index.
"""

from collections.abc import Sequence

from hub_backend.models.index import University
from hub_backend.services.spotted import SpottedChannelEntry

SPOTTED_CHANNELS: tuple[SpottedChannelEntry, ...] = (
    SpottedChannelEntry(
        username="Spotted_DMI",
        bot="Spotted_DMI_bot",
        name="Spotted DMI",
        university="unict",
        department="dmi",
    ),
)


def channels_in_index(
    channels: Sequence[SpottedChannelEntry], universities: Sequence[University]
) -> list[SpottedChannelEntry]:
    """Keep the channels whose university, and department if any, are in the index."""
    departments = {
        university.id: {department.id for department in university.departments}
        for university in universities
    }
    return [
        channel
        for channel in channels
        if channel.university in departments
        and (channel.department is None or channel.department in departments[channel.university])
    ]
